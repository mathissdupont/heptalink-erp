"""
Personnel Modülü - Veritabanı Şeması
Personnel Module - Database Schema
"""

import os
import sqlite3
from pathlib import Path
from typing import Optional, List, Dict, Any
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

def _is_running_in_docker() -> bool:
    return Path("/.dockerenv").exists() or os.getenv("RUNNING_IN_DOCKER") == "1"


# Veritabanı dosya yolu
# Docker-for-Windows bind-mount üzerinde SQLite "disk I/O error" çıkarabildiği için,
# container içinde varsayılan olarak volume path kullanıyoruz.
_default_db_path = "/app/data/personnel.db" if _is_running_in_docker() else str(Path(__file__).parent / "db" / "personnel.db")
DB_PATH = Path(os.getenv("PERSONNEL_DB_PATH", _default_db_path))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

# Enum değerleri
class EmployeeStatus:
    ACTIVE = 'ACTIVE'
    ON_LEAVE = 'ON_LEAVE'
    TERMINATED = 'TERMINATED'
    SUSPENDED = 'SUSPENDED'

class ShiftType:
    MORNING = 'MORNING'
    EVENING = 'EVENING'
    NIGHT = 'NIGHT'
    FULL_DAY = 'FULL_DAY'
    CUSTOM = 'CUSTOM'

class LeaveStatus:
    PENDING = 'PENDING'
    APPROVED = 'APPROVED'
    REJECTED = 'REJECTED'
    CANCELLED = 'CANCELLED'

class LeaveType:
    ANNUAL = 'ANNUAL'
    SICK = 'SICK'
    UNPAID = 'UNPAID'
    MATERNITY = 'MATERNITY'
    PATERNITY = 'PATERNITY'


class PersonnelDB:
    """Personnel modülü veritabanı"""
    
    _instance: Optional['PersonnelDB'] = None
    _connection: Optional[sqlite3.Connection] = None
    db_path = DB_PATH
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(PersonnelDB, cls).__new__(cls)
        return cls._instance
    
    def __init__(self):
        if self._connection is None:
            self._connect()
    
    def _connect(self):
        """SQLite bağlantısını kur"""
        try:
            # check_same_thread=False: Flask'ın çoklu thread isteği desteklemesi için
            # tek bağlantıyı thread'ler arası kullanıma açıyoruz. WAL + timeout ile güvenli.
            self._connection = sqlite3.connect(
                str(self.db_path),
                check_same_thread=False,
                timeout=30
            )
            self._connection.row_factory = sqlite3.Row

            # WAL mode: Concurrent read/write (bind-mount üzerinde hata verebilir)
            try:
                self._connection.execute('PRAGMA journal_mode=WAL')
                self._connection.execute('PRAGMA synchronous=NORMAL')
            except Exception as pragma_err:
                logger.warning(f"⚠️ WAL not available for personnel DB, falling back to DELETE: {pragma_err}")
                self._connection.execute('PRAGMA journal_mode=DELETE')
                self._connection.execute('PRAGMA synchronous=FULL')

            logger.info(f"✅ Personnel database connected: {self.db_path}")
            self._initialize_schema()
        except Exception as e:
            logger.error(f"❌ Database connection failed: {e}")
            raise
    
    def _initialize_schema(self):
        """Veritabanı şemasını oluştur"""
        try:
            cursor = self._connection.cursor()
            
            # Employees tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS employees (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    firstName TEXT NOT NULL,
                    lastName TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    phone TEXT,
                    department TEXT NOT NULL,
                    position TEXT NOT NULL,
                    salary REAL NOT NULL,
                    salaryPaymentDay INTEGER DEFAULT 1,
                    lastPaymentDate TEXT,
                    startDate TEXT NOT NULL,
                    endDate TEXT,
                    status TEXT NOT NULL DEFAULT 'ACTIVE',
                    workType TEXT DEFAULT 'Tam Zamanlı',
                    isShiftWorker INTEGER NOT NULL DEFAULT 0,
                    avatar TEXT,
                    address TEXT,
                    city TEXT,
                    country TEXT DEFAULT 'Türkiye',
                    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department)')
            
            # Shifts tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS shifts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employeeId INTEGER NOT NULL,
                    date TEXT NOT NULL,
                    startTime TEXT NOT NULL,
                    endTime TEXT NOT NULL,
                    type TEXT NOT NULL,
                    notes TEXT,
                    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE
                )
            ''')
            
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_shifts_employeeId ON shifts(employeeId)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_shifts_date ON shifts(date)')
            
            # Leaves tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS leaves (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employeeId INTEGER NOT NULL,
                    startDate TEXT NOT NULL,
                    endDate TEXT NOT NULL,
                    type TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'PENDING',
                    reason TEXT,
                    approvedBy TEXT,
                    approvedAt TEXT,
                    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE
                )
            ''')
            
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_leaves_employeeId ON leaves(employeeId)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_leaves_status ON leaves(status)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_leaves_startDate ON leaves(startDate)')
            
            # ShiftPresets tablosu
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS shift_presets (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    startTime TEXT NOT NULL,
                    endTime TEXT NOT NULL,
                    color TEXT DEFAULT '#3B82F6',
                    isActive INTEGER NOT NULL DEFAULT 1,
                    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_shift_presets_isActive ON shift_presets(isActive)')
            
            self._connection.commit()
            
            # Varsayılan shift ön ayarlarını ekle
            self._insert_default_presets()
            
            logger.info("✅ Personnel database schema initialized")
        except Exception as e:
            logger.error(f"❌ Schema initialization failed: {e}")
            raise
    
    def _insert_default_presets(self):
        """Varsayılan shift ön ayarlarını ekle"""
        try:
            cursor = self._connection.cursor()
            
            # Eğer zaten presetler varsa, skip et
            cursor.execute('SELECT COUNT(*) as count FROM shift_presets')
            if cursor.fetchone()['count'] > 0:
                return
            
            cursor.execute('''
                INSERT INTO shift_presets (name, startTime, endTime, color) VALUES
                ('Sabah Vardiyası', '08:00', '16:00', '#FBBF24'),
                ('Öğle Vardiyası', '12:00', '20:00', '#FB923C'),
                ('Akşam Vardiyası', '16:00', '00:00', '#F97316'),
                ('Gece Vardiyası', '00:00', '08:00', '#3B82F6'),
                ('Tam Gün', '09:00', '18:00', '#10B981')
            ''')
            
            self._connection.commit()
            logger.info("✅ Default shift presets inserted")
        except Exception as e:
            logger.warning(f"⚠️ Default presets insertion: {e}")
    
    @property
    def connection(self) -> sqlite3.Connection:
        """Bağlantı property'si"""
        return self._connection
    
    def execute(self, query: str, params: tuple = ()) -> List[Dict]:
        """SQL sorgusu çalıştır"""
        try:
            cursor = self._connection.cursor()
            cursor.execute(query, params)
            results = cursor.fetchall()
            return [dict(row) for row in results]
        except Exception as e:
            logger.error(f"❌ Query failed: {e}")
            raise
    
    def execute_one(self, query: str, params: tuple = ()) -> Optional[Dict]:
        """Tek satır döndüren sorgu"""
        results = self.execute(query, params)
        return results[0] if results else None
    
    def insert(self, table: str, data: Dict[str, Any]) -> int:
        """Veri ekle"""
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
    
        def migrate_add_role_column(self):
            import sqlite3
            db_path = DB_PATH if 'DB_PATH' in globals() else 'db/personnel.db'
            conn = sqlite3.connect(db_path)
            try:
                cur = conn.cursor()
                cur.execute("PRAGMA table_info(users)")
                columns = [row[1] for row in cur.fetchall()]
                if 'role' not in columns:
                    cur.execute("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'employee'")
                    conn.commit()
            except Exception as e:
                print(f"[MIGRATION] Could not add 'role' column: {e}")
            finally:
                conn.close()


def get_personnel_db() -> PersonnelDB:
    """Personnel veritabanı singleton'ı getir"""
    return PersonnelDB()
