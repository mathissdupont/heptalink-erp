"""
Modül Yöneticisi
Module Manager Service for Central Coordination
"""

import json
import logging
from typing import List, Dict, Optional, Any
from datetime import datetime
from .database import get_core_db

logger = logging.getLogger(__name__)


class ModuleManager:
    """Merkezi modül yönetim servisi"""
    
    def __init__(self):
        self.db = get_core_db()
    
    # ===== MODÜLLERİ YÖNET =====
    
    def register_module(self, name: str, config: Dict[str, Any]) -> Dict[str, Any]:
        """Yeni modülü sisteme kaydet"""
        try:
            existing = self.get_module_by_name(name)
            if existing:
                # Varsa güncelle
                self.db.update('modules', {
                    'status': config.get('status', 'ACTIVE'),
                    'version': config.get('version', '1.0.0'),
                    'updatedAt': datetime.now().isoformat()
                }, {'name': name})
                logger.info(f"✅ Module updated: {name}")
                return self.get_module_by_name(name)
            else:
                # Yeni ekle
                module_id = self.db.insert('modules', {
                    'name': name,
                    'displayName': config.get('displayName', name),
                    'description': config.get('description', ''),
                    'version': config.get('version', '1.0.0'),
                    'status': config.get('status', 'ACTIVE'),
                    'path': config.get('path', f'/app/{name}'),
                    'hasBackend': config.get('hasBackend', 1),
                    'databasePath': config.get('databasePath', f'backend/db/{name}.db'),
                    'icon': config.get('icon', '📦'),
                    'color': config.get('color', '#95a5a6'),
                })
                logger.info(f"✅ Module registered: {name} (ID: {module_id})")
                return self.get_module_by_id(module_id)
        except Exception as e:
            logger.error(f"❌ Module registration failed: {e}")
            raise
    
    def get_module_by_id(self, module_id: int) -> Optional[Dict]:
        """ID ile modülü getir"""
        return self.db.execute_one('SELECT * FROM modules WHERE id = ?', (module_id,))
    
    def get_module_by_name(self, name: str) -> Optional[Dict]:
        """Adı ile modülü getir"""
        return self.db.execute_one('SELECT * FROM modules WHERE name = ?', (name,))
    
    def get_all_modules(self, active_only: bool = False) -> List[Dict]:
        """Tüm modülleri getir"""
        query = 'SELECT * FROM modules'
        if active_only:
            query += " WHERE status = 'ACTIVE'"
        query += ' ORDER BY id'
        return self.db.execute(query)
    
    def update_module_status(self, module_id: int, status: str) -> Dict:
        """Modül durumunu güncelle (ACTIVE, INACTIVE, MAINTENANCE)"""
        if status not in ['ACTIVE', 'INACTIVE', 'MAINTENANCE']:
            raise ValueError(f"Invalid status: {status}")
        
        self.db.update('modules', {
            'status': status,
            'updatedAt': datetime.now().isoformat()
        }, {'id': module_id})
        
        logger.info(f"✅ Module {module_id} status updated to {status}")
        return self.get_module_by_id(module_id)
    
    def delete_module(self, module_id: int) -> bool:
        """
        Modülü sil (CASCADE: ilişkili tüm verileri temizle)
        Modülün güvenle kaldırılmasını sağlar
        """
        try:
            module = self.get_module_by_id(module_id)
            if not module:
                raise ValueError(f"Module not found: {module_id}")
            
            module_name = module['name']
            
            # 1. Bu modülün yayımladığı olayları sil
            self.db.delete('module_events', {'sourceModuleId': module_id})
            logger.info(f"  ✓ Deleted events from {module_name}")
            
            # 2. Bu modüle yönelik olayları sil
            self.db.delete('module_events', {'targetModuleId': module_id})
            logger.info(f"  ✓ Deleted events to {module_name}")
            
            # 3. Bağımlılıkları sil (kaynak)
            self.db.delete('module_relationships', {'sourceModuleId': module_id})
            logger.info(f"  ✓ Deleted outgoing relationships from {module_name}")
            
            # 4. Bağımlılıkları sil (hedef)
            self.db.delete('module_relationships', {'targetModuleId': module_id})
            logger.info(f"  ✓ Deleted incoming relationships to {module_name}")
            
            # 5. Cross-module referansları sil (kaynak)
            self.db.delete('cross_module_refs', {'sourceModuleName': module_name})
            logger.info(f"  ✓ Deleted outgoing references from {module_name}")
            
            # 6. Cross-module referansları sil (hedef)
            self.db.delete('cross_module_refs', {'targetModuleName': module_name})
            logger.info(f"  ✓ Deleted incoming references to {module_name}")
            
            # 7. Modülü sil
            self.db.delete('modules', {'id': module_id})
            logger.info(f"✅ Module deleted with cascade: {module_name}")
            
            return True
        except Exception as e:
            logger.error(f"❌ Module deletion failed: {e}")
            raise
    
    # ===== OLAYLARI YÖNET (PUB/SUB) =====
    
    def publish_event(self, source_module_id: int, event_type: str, 
                     event_data: Dict, target_module_id: Optional[int] = None) -> Dict:
        """Olay yayımla"""
        try:
            event_id = self.db.insert('module_events', {
                'sourceModuleId': source_module_id,
                'eventType': event_type,
                'eventData': json.dumps(event_data),
                'targetModuleId': target_module_id,
                'status': 'PENDING',
            })
            logger.info(f"✅ Event published: {event_type} (ID: {event_id})")
            return self.get_event_by_id(event_id)
        except Exception as e:
            logger.error(f"❌ Event publish failed: {e}")
            raise
    
    def get_event_by_id(self, event_id: int) -> Optional[Dict]:
        """Olayı getir"""
        return self.db.execute_one('SELECT * FROM module_events WHERE id = ?', (event_id,))
    
    def get_pending_events(self, module_id: Optional[int] = None) -> List[Dict]:
        """Bekleyen olayları getir"""
        if module_id:
            query = '''
                SELECT * FROM module_events 
                WHERE status = 'PENDING' 
                AND (targetModuleId = ? OR targetModuleId IS NULL)
                ORDER BY createdAt ASC
            '''
            events = self.db.execute(query, (module_id,))
        else:
            events = self.db.execute(
                'SELECT * FROM module_events WHERE status = "PENDING" ORDER BY createdAt ASC'
            )
        
        # JSON parse et
        for event in events:
            if event['eventData']:
                event['eventData'] = json.loads(event['eventData'])
        
        return events
    
    def mark_event_processed(self, event_id: int) -> Dict:
        """Olayı işlenmiş olarak işaretle"""
        self.db.update('module_events', {
            'status': 'PROCESSED',
            'processedAt': datetime.now().isoformat()
        }, {'id': event_id})
        
        logger.info(f"✅ Event marked as processed: {event_id}")
        return self.get_event_by_id(event_id)
    
    def get_event_history(self, source_module_id: Optional[int] = None, limit: int = 100) -> List[Dict]:
        """Olay geçmişini getir"""
        if source_module_id:
            query = 'SELECT * FROM module_events WHERE sourceModuleId = ? ORDER BY createdAt DESC LIMIT ?'
            events = self.db.execute(query, (source_module_id, limit))
        else:
            events = self.db.execute(
                f'SELECT * FROM module_events ORDER BY createdAt DESC LIMIT {limit}'
            )
        
        for event in events:
            if event['eventData']:
                event['eventData'] = json.loads(event['eventData'])
        
        return events
    
    # ===== BAĞIMLILIKLARINI YÖNET =====
    
    def create_relationship(self, source_module_id: int, target_module_id: int, 
                          rel_type: str, metadata: Optional[Dict] = None) -> Dict:
        """İlişki oluştur"""
        try:
            rel_id = self.db.insert('module_relationships', {
                'sourceModuleId': source_module_id,
                'targetModuleId': target_module_id,
                'type': rel_type,
                'metadata': json.dumps(metadata or {}),
            })
            logger.info(f"✅ Relationship created: {source_module_id} -{rel_type}-> {target_module_id}")
            return self.get_relationship_by_id(rel_id)
        except Exception as e:
            logger.error(f"❌ Relationship creation failed: {e}")
            raise
    
    def get_relationship_by_id(self, rel_id: int) -> Optional[Dict]:
        """İlişki getir"""
        return self.db.execute_one('SELECT * FROM module_relationships WHERE id = ?', (rel_id,))
    
    def get_module_relationships(self, module_id: int, direction: str = 'both') -> List[Dict]:
        """Modülün ilişkilerini getir (incoming/outgoing/both)"""
        if direction == 'source':
            query = 'SELECT * FROM module_relationships WHERE sourceModuleId = ?'
            rels = self.db.execute(query, (module_id,))
        elif direction == 'target':
            query = 'SELECT * FROM module_relationships WHERE targetModuleId = ?'
            rels = self.db.execute(query, (module_id,))
        else:  # both
            query = '''
                SELECT * FROM module_relationships 
                WHERE sourceModuleId = ? OR targetModuleId = ?
            '''
            rels = self.db.execute(query, (module_id, module_id))
        
        for rel in rels:
            if rel['metadata']:
                rel['metadata'] = json.loads(rel['metadata'])
        
        return rels
    
    def delete_relationship(self, source_module_id: int, target_module_id: int) -> bool:
        """İlişki sil"""
        self.db.delete('module_relationships', {
            'sourceModuleId': source_module_id,
            'targetModuleId': target_module_id
        })
        logger.info(f"✅ Relationship deleted: {source_module_id} -> {target_module_id}")
        return True
    
    # ===== CROSS-MODULE REFERANSLARI YÖNET =====
    
    def create_cross_ref(self, source_module: str, target_module: str,
                        source_id: str, target_id: str, ref_type: str,
                        metadata: Optional[Dict] = None) -> Dict:
        """Cross-module referansı oluştur"""
        try:
            ref_id = self.db.insert('cross_module_refs', {
                'sourceModuleName': source_module,
                'targetModuleName': target_module,
                'sourceId': source_id,
                'targetId': target_id,
                'refType': ref_type,
                'metadata': json.dumps(metadata or {}),
            })
            logger.info(f"✅ Cross-ref created: {source_module}:{source_id} -({ref_type})-> {target_module}:{target_id}")
            return self.get_cross_ref_by_id(ref_id)
        except Exception as e:
            logger.error(f"❌ Cross-ref creation failed: {e}")
            raise
    
    def get_cross_ref_by_id(self, ref_id: int) -> Optional[Dict]:
        """Cross-ref getir"""
        return self.db.execute_one('SELECT * FROM cross_module_refs WHERE id = ?', (ref_id,))
    
    def get_cross_refs(self, source_module: str, source_id: str) -> List[Dict]:
        """Çıkış referanslarını getir"""
        query = '''
            SELECT * FROM cross_module_refs 
            WHERE sourceModuleName = ? AND sourceId = ?
        '''
        refs = self.db.execute(query, (source_module, source_id))
        
        for ref in refs:
            if ref['metadata']:
                ref['metadata'] = json.loads(ref['metadata'])
        
        return refs
    
    def get_reverse_cross_refs(self, target_module: str, target_id: str) -> List[Dict]:
        """Giriş referanslarını getir"""
        query = '''
            SELECT * FROM cross_module_refs 
            WHERE targetModuleName = ? AND targetId = ?
        '''
        refs = self.db.execute(query, (target_module, target_id))
        
        for ref in refs:
            if ref['metadata']:
                ref['metadata'] = json.loads(ref['metadata'])
        
        return refs
    
    def delete_cross_ref(self, source_module: str, source_id: str,
                        target_module: str, target_id: str) -> bool:
        """Cross-ref sil"""
        self.db.delete('cross_module_refs', {
            'sourceModuleName': source_module,
            'sourceId': source_id,
            'targetModuleName': target_module,
            'targetId': target_id
        })
        logger.info(f"✅ Cross-ref deleted: {source_module}:{source_id} -> {target_module}:{target_id}")
        return True
    
    # ===== AYARLARI YÖNET =====
    
    def get_setting(self, key: str) -> Optional[str]:
        """Ayarı getir"""
        result = self.db.execute_one(
            'SELECT value FROM system_settings WHERE key = ?', (key,)
        )
        return result['value'] if result else None
    
    def get_setting_typed(self, key: str, type_: str = 'string') -> Any:
        """Ayarı türüne göre getir"""
        value = self.get_setting(key)
        if value is None:
            return None
        
        if type_ == 'json':
            return json.loads(value)
        elif type_ == 'boolean':
            return value.lower() in ('true', '1', 'yes')
        elif type_ == 'number':
            return float(value)
        else:
            return value
    
    def get_all_settings(self) -> Dict[str, str]:
        """Tüm ayarları getir"""
        settings = self.db.execute('SELECT key, value FROM system_settings')
        return {s['key']: s['value'] for s in settings}
    
    def set_setting(self, key: str, value: str, type_: str = 'string', 
                   description: Optional[str] = None) -> Dict:
        """Ayarı ayarla"""
        try:
            existing = self.db.execute_one(
                'SELECT id FROM system_settings WHERE key = ?', (key,)
            )
            
            if existing:
                self.db.update('system_settings', {
                    'value': value,
                    'type': type_,
                    'updatedAt': datetime.now().isoformat()
                }, {'key': key})
            else:
                self.db.insert('system_settings', {
                    'key': key,
                    'value': value,
                    'type': type_,
                    'description': description or '',
                })
            
            logger.info(f"✅ Setting updated: {key}")
            return self.db.execute_one(
                'SELECT * FROM system_settings WHERE key = ?', (key,)
            )
        except Exception as e:
            logger.error(f"❌ Setting update failed: {e}")
            raise
    
    # ===== SİSTEM SAĞLIĞI =====
    
    def get_system_health(self) -> Dict[str, Any]:
        """Sistem sağlığını kontrol et"""
        try:
            modules = self.get_all_modules()
            active_count = sum(1 for m in modules if m['status'] == 'ACTIVE')
            
            pending_events = self.db.execute(
                'SELECT COUNT(*) as count FROM module_events WHERE status = "PENDING"'
            )[0]['count']
            
            return {
                'timestamp': datetime.now().isoformat(),
                'database': {
                    'status': 'connected',
                    'type': 'SQLite (Core)',
                    'path': str(self.db._connection),
                },
                'modules': {
                    'total': len(modules),
                    'active': active_count,
                    'inactive': len(modules) - active_count,
                    'list': [m['name'] for m in modules],
                },
                'events': {
                    'pending': pending_events,
                },
                'system': self.get_all_settings(),
            }
        except Exception as e:
            logger.error(f"❌ Health check failed: {e}")
            return {'status': 'error', 'message': str(e)}


def get_module_manager() -> ModuleManager:
    """Module Manager singleton'ı getir"""
    if not hasattr(get_module_manager, '_instance'):
        get_module_manager._instance = ModuleManager()
    return get_module_manager._instance
