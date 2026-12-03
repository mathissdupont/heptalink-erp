"""
Merkezi Veritabanı Yönetimi
Central Database Management for Heptalink ERP
"""

import os
import sqlite3
import json
from pathlib import Path
from typing import Optional, List, Dict, Any
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

def _is_running_in_docker() -> bool:
    return Path("/.dockerenv").exists() or os.getenv("RUNNING_IN_DOCKER") == "1"


# Veritabanı dosya yolu
# Docker-for-Windows bind-mount üzerinde SQLite WAL, "disk I/O error" çıkarabildiği için,
# container içinde varsayılan olarak named volume path kullanıyoruz.
_default_db_path = "/app/data/core.db" if _is_running_in_docker() else str(Path(__file__).parent.parent / "db" / "core.db")
DB_PATH = Path(os.getenv("CORE_DB_PATH", _default_db_path))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

class CoreDB:
    """Merkezi veritabanı singleton"""
    _instance: Optional['CoreDB'] = None
    _connection: Optional[sqlite3.Connection] = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(CoreDB, cls).__new__(cls)
        return cls._instance
    
    def __init__(self):
        if self._connection is None:
            self._connect()
    
    def _connect(self):
        """SQLite bağlantısını kur"""
        try:
            # check_same_thread=False: Farklı thread'lerde kullanımı sağla (WAL + timeout ile güvenli)
            self._connection = sqlite3.connect(
                str(DB_PATH),
                check_same_thread=False,
                timeout=30
            )
            self._connection.row_factory = sqlite3.Row

            # WAL mode: Concurrent read/write (bazı filesystem'lerde desteklenmeyebilir)
            journal_mode = os.getenv("SQLITE_JOURNAL_MODE", "WAL")
            try:
                self._connection.execute(f"PRAGMA journal_mode={journal_mode}")
                self._connection.execute('PRAGMA synchronous=NORMAL')
            except Exception as pragma_err:
                logger.warning(
                    f"⚠️ SQLite journal_mode={journal_mode} failed for core DB, falling back to DELETE: {pragma_err}"
                )
                self._connection.execute('PRAGMA journal_mode=DELETE')
                self._connection.execute('PRAGMA synchronous=FULL')

            # Avoid long busy errors under concurrent startup/reload
            try:
                self._connection.execute('PRAGMA busy_timeout=5000')
            except Exception:
                pass

            logger.info(f"✅ Core database connected: {DB_PATH}")
            self._initialize_schema()
        except Exception as e:
            logger.error(f"❌ Database connection failed: {e}")
            raise
    
    def _initialize_schema(self):
        """Veritabanı şemasını oluştur"""
        try:
            cursor = self._connection.cursor()
            
            # 1. modules tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS modules (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT UNIQUE NOT NULL,
                    displayName TEXT NOT NULL,
                    description TEXT,
                    version TEXT DEFAULT '1.0.0',
                    status TEXT DEFAULT 'ACTIVE',
                    path TEXT,
                    hasBackend INTEGER DEFAULT 1,
                    databasePath TEXT,
                    icon TEXT,
                    color TEXT,
                    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
                    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # 2. module_relationships tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS module_relationships (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sourceModuleId INTEGER NOT NULL,
                    targetModuleId INTEGER NOT NULL,
                    type TEXT NOT NULL,
                    metadata TEXT,
                    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY(sourceModuleId) REFERENCES modules(id),
                    FOREIGN KEY(targetModuleId) REFERENCES modules(id),
                    UNIQUE(sourceModuleId, targetModuleId, type)
                )
            ''')
            
            # 3. module_events tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS module_events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sourceModuleId INTEGER NOT NULL,
                    eventType TEXT NOT NULL,
                    eventData TEXT,
                    targetModuleId INTEGER,
                    status TEXT DEFAULT 'PENDING',
                    processedAt TEXT,
                    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY(sourceModuleId) REFERENCES modules(id),
                    FOREIGN KEY(targetModuleId) REFERENCES modules(id)
                )
            ''')
            
            # 4. cross_module_refs tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS cross_module_refs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sourceModuleName TEXT NOT NULL,
                    targetModuleName TEXT NOT NULL,
                    sourceId TEXT NOT NULL,
                    targetId TEXT NOT NULL,
                    refType TEXT NOT NULL,
                    metadata TEXT,
                    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(sourceModuleName, targetModuleName, sourceId, targetId, refType)
                )
            ''')
            
            # 5. system_settings tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS system_settings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    key TEXT UNIQUE NOT NULL,
                    value TEXT,
                    type TEXT DEFAULT 'string',
                    description TEXT,
                    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # 6. global_users tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS global_users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    email TEXT,
                    role TEXT DEFAULT 'user',
                    permissions TEXT,
                    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
                    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # İndeksler oluştur
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_modules_status ON modules(status)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_events_status ON module_events(status)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_events_source ON module_events(sourceModuleId)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_relationships_source ON module_relationships(sourceModuleId)')
            
            self._connection.commit()
            
            # Varsayılan modülleri ekle (var mıysa skip et)
            self._insert_default_modules()
            
            logger.info("✅ Database schema initialized")
        except Exception as e:
            logger.error(f"❌ Schema initialization failed: {e}")
            raise
    
    def _insert_default_modules(self):
        """Varsayılan modülleri ekle"""
        try:
            cursor = self._connection.cursor()
            
            # Eğer zaten modüller varsa, skip et
            cursor.execute('SELECT COUNT(*) as count FROM modules')
            if cursor.fetchone()['count'] > 0:
                return
            
            default_modules = [
                ('personnel', 'Personel Yönetimi', 'Çalışan, izin, vardiya yönetimi', '👥', '#3498db'),
                ('inventory', 'Stok Yönetimi', 'Ürün, depo, stok takibi', '📦', '#e74c3c'),
                ('accounting', 'Muhasebe', 'Mali işler, giderler, gelirler', '💰', '#2ecc71'),
                ('crm', 'Müşteri İlişkileri', 'Müşteriler, satış, iletişim', '👨‍💼', '#f39c12'),
                ('procurement', 'Satın Alma', 'Tedarikçiler, siparişler, teklif', '🛒', '#9b59b6'),
                ('projects', 'Proje Yönetimi', 'Projeler, görevler, takvim', '📊', '#1abc9c'),
                ('quality', 'Kalite Kontrol', 'Kalite testi, muayene, rapor', '✅', '#34495e'),
                ('maintenance', 'Bakım Yönetimi', 'Bakım planı, arızalar, yedek parça', '🔧', '#c0392b'),
                ('sales', 'Satış Yönetimi', 'Siparişler, teklifler, faturalar', '💵', '#16a085'),
            ]
            
            for name, displayName, description, icon, color in default_modules:
                cursor.execute('''
                    INSERT OR IGNORE INTO modules 
                    (name, displayName, description, version, status, icon, color, hasBackend)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ''', (name, displayName, description, '1.0.0', 'INACTIVE', icon, color, 0))
            
            self._connection.commit()
            logger.info("✅ Default modules inserted")
        except Exception as e:
            logger.warning(f"⚠️ Default modules insertion: {e}")
    
    def get_connection(self) -> sqlite3.Connection:
        """Veritabanı bağlantısını getir"""
        if self._connection is None:
            self._connect()
        return self._connection
    
    def execute(self, query: str, params: tuple = ()) -> List[Dict]:
        """SQL sorgusu çalıştır ve sonuçları döndür"""
        try:
            cursor = self._connection.cursor()
            cursor.execute(query, params)
            results = cursor.fetchall()
            return [dict(row) for row in results]
        except Exception as e:
            logger.error(f"❌ Query failed: {e}\nQuery: {query}")
            raise
    
    def execute_one(self, query: str, params: tuple = ()) -> Optional[Dict]:
        """Tek satır döndüren sorgu"""
        results = self.execute(query, params)
        return results[0] if results else None
    
    def insert(self, table: str, data: Dict[str, Any]) -> int:
        """Veri ekle ve ID döndür"""
        try:
            cursor = self._connection.cursor()
            columns = ', '.join(data.keys())
            placeholders = ', '.join('?' * len(data))
            query = f'INSERT INTO {table} ({columns}) VALUES ({placeholders})'
            cursor.execute(query, tuple(data.values()))
            self._connection.commit()
            return cursor.lastrowid
        except Exception as e:
            logger.error(f"❌ Insert failed: {e}")
            raise
    
    def update(self, table: str, data: Dict[str, Any], where: Dict[str, Any]) -> int:
        """Veri güncelle"""
        try:
            cursor = self._connection.cursor()
            set_clause = ', '.join(f'{k}=?' for k in data.keys())
            where_clause = ' AND '.join(f'{k}=?' for k in where.keys())
            query = f'UPDATE {table} SET {set_clause} WHERE {where_clause}'
            cursor.execute(query, tuple(data.values()) + tuple(where.values()))
            self._connection.commit()
            return cursor.rowcount
        except Exception as e:
            logger.error(f"❌ Update failed: {e}")
            raise
    
    def delete(self, table: str, where: Dict[str, Any]) -> int:
        """Veri sil"""
        try:
            cursor = self._connection.cursor()
            where_clause = ' AND '.join(f'{k}=?' for k in where.keys())
            query = f'DELETE FROM {table} WHERE {where_clause}'
            cursor.execute(query, tuple(where.values()))
            self._connection.commit()
            return cursor.rowcount
        except Exception as e:
            logger.error(f"❌ Delete failed: {e}")
            raise
    
    def close(self):
        """Bağlantıyı kapat"""
        if self._connection:
            self._connection.close()
            self._connection = None
            logger.info("✅ Database connection closed")


def get_core_db() -> CoreDB:
    """Merkezi veritabanı singleton'ı getir"""
    return CoreDB()
