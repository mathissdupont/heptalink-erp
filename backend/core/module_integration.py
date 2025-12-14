"""
ModuleIntegration - Modüllerin Merkezi Sistem ile İletişimi
ModuleIntegration Client Library for Modules to Communicate with Central System
"""

import json
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime
from .module_manager import get_module_manager

logger = logging.getLogger(__name__)


class ModuleIntegration:
    """
    Modüllerin merkezi sistemle iletişim kurması için client sınıfı
    
    Örnek kullanım:
    ```python
    integration = ModuleIntegration(1, 'personnel')
    
    # Olay yayımla
    await integration.publish_event('employee_created', {'employeeId': 123})
    
    # Bekleyen olayları kontrol et
    events = await integration.get_pending_events()
    ```
    """
    
    def __init__(self, module_id: int, module_name: str):
        self.module_id = module_id
        self.module_name = module_name
        self.manager = get_module_manager()
        logger.info(f"🔗 ModuleIntegration initialized: {module_name} (ID: {module_id})")
    
    # ===== OLAYLAR =====
    
    async def publish_event(self, event_type: str, event_data: Dict[str, Any],
                           target_module_id: Optional[int] = None) -> Dict:
        """
        Olay yayımla
        
        Args:
            event_type: Olay türü (e.g., 'employee_created')
            event_data: Olay verileri
            target_module_id: Hedef modül ID (opsiyonel, broadcast için)
        
        Returns:
            Yayımlanmış olay bilgileri
        """
        try:
            event = self.manager.publish_event(
                self.module_id,
                event_type,
                event_data,
                target_module_id
            )
            self.log(f"Event yayımlandı: {event_type}", event)
            return event
        except Exception as e:
            self.error(f"Event yayımlaması başarısız: {event_type}", e)
            raise
    
    async def get_pending_events(self) -> Dict[str, Any]:
        """Bekleyen olayları getir"""
        try:
            events = self.manager.get_pending_events(self.module_id)
            return {
                'count': len(events),
                'data': events,
            }
        except Exception as e:
            self.error("Bekleyen olaylar alınamadı", e)
            raise
    
    async def mark_event_processed(self, event_id: int) -> Dict:
        """Olayı işlenmiş olarak işaretle"""
        try:
            event = self.manager.mark_event_processed(event_id)
            self.log(f"Olay işlenmiş olarak işaretlendi: {event_id}", event)
            return event
        except Exception as e:
            self.error(f"Olay işaretlemesi başarısız: {event_id}", e)
            raise
    
    async def get_event_history(self, limit: int = 50) -> List[Dict]:
        """Olay geçmişini getir"""
        try:
            events = self.manager.get_event_history(self.module_id, limit)
            self.log(f"Olay geçmişi alındı: {len(events)} olay")
            return events
        except Exception as e:
            self.error("Olay geçmişi alınamadı", e)
            raise
    
    # ===== CROSS-MODULE REFERANSLARI =====
    
    async def create_reference(self, target_module: str, source_id: str,
                              target_id: str, ref_type: str,
                              metadata: Optional[Dict] = None) -> Dict:
        """
        Başka modüldeki nesneye referans oluştur
        
        Örnek:
        ```python
        # Çalışan → Proje ataması
        await integration.create_reference(
            'projects',
            '123',  # employee ID
            'proj-001',  # project ID
            'assigned_to'
        )
        ```
        """
        try:
            ref = self.manager.create_cross_ref(
                self.module_name,
                target_module,
                source_id,
                target_id,
                ref_type,
                metadata
            )
            self.log(f"Referans oluşturuldu: {target_module}", ref)
            return ref
        except Exception as e:
            self.error(f"Referans oluşturması başarısız: {target_module}", e)
            raise
    
    async def get_references(self, source_id: str) -> List[Dict]:
        """Çıkış referanslarını getir (bu modülden diğer modüllere)"""
        try:
            refs = self.manager.get_cross_refs(self.module_name, source_id)
            self.log(f"Çıkış referansları alındı: {len(refs)}")
            return refs
        except Exception as e:
            self.error("Referanslar alınamadı", e)
            raise
    
    async def get_reverse_references(self, target_id: str) -> List[Dict]:
        """Giriş referanslarını getir (diğer modüllerden bu modüle)"""
        try:
            refs = self.manager.get_reverse_cross_refs(self.module_name, target_id)
            self.log(f"Giriş referansları alındı: {len(refs)}")
            return refs
        except Exception as e:
            self.error("Ters referanslar alınamadı", e)
            raise
    
    async def delete_reference(self, target_module: str, source_id: str,
                              target_id: str) -> bool:
        """Referansı sil"""
        try:
            result = self.manager.delete_cross_ref(
                self.module_name,
                source_id,
                target_module,
                target_id
            )
            self.log(f"Referans silindi: {target_module}")
            return result
        except Exception as e:
            self.error("Referans silmesi başarısız", e)
            raise
    
    # ===== BAĞIMLILILIKLAR =====
    
    async def get_dependencies(self) -> List[Dict]:
        """Bu modülün bağımlı olduğu modülleri getir"""
        try:
            relationships = self.manager.get_module_relationships(self.module_id, 'source')
            depends = [r for r in relationships if r['type'] == 'depends_on']
            self.log(f"Bağımlılıklar alındı: {len(depends)}")
            return depends
        except Exception as e:
            self.error("Bağımlılıklar alınamadı", e)
            raise
    
    async def get_dependents(self) -> List[Dict]:
        """Bu modüle bağımlı olan modülleri getir"""
        try:
            relationships = self.manager.get_module_relationships(self.module_id, 'target')
            dependents = [r for r in relationships if r['type'] == 'depends_on']
            self.log(f"Bağlı modüller alındı: {len(dependents)}")
            return dependents
        except Exception as e:
            self.error("Bağlı modüller alınamadı", e)
            raise
    
    # ===== SISTEM AYARLARI =====
    
    async def get_setting(self, key: str) -> Optional[str]:
        """Global sistem ayarını getir"""
        try:
            value = self.manager.get_setting(key)
            self.log(f"Ayar alındı: {key}", value)
            return value
        except Exception as e:
            self.error(f"Ayar alınamadı: {key}", e)
            raise
    
    async def get_all_settings(self) -> Dict[str, str]:
        """Tüm sistem ayarlarını getir"""
        try:
            settings = self.manager.get_all_settings()
            self.log(f"Tüm ayarlar alındı: {len(settings)} ayar")
            return settings
        except Exception as e:
            self.error("Ayarlar alınamadı", e)
            raise
    
    async def set_setting(self, key: str, value: str) -> Dict:
        """Sistem ayarını değiştir"""
        try:
            result = self.manager.set_setting(key, value)
            self.log(f"Ayar güncellendi: {key}", result)
            return result
        except Exception as e:
            self.error(f"Ayar güncellemesi başarısız: {key}", e)
            raise
    
    # ===== SİSTEM SAĞ LIĞI =====
    
    async def get_system_health(self) -> Dict[str, Any]:
        """Sistem sağlığını kontrol et"""
        try:
            health = self.manager.get_system_health()
            self.log("Sistem sağlığı kontrol edildi", health)
            return health
        except Exception as e:
            self.error("Sistem sağlığı kontrol edilemedi", e)
            raise
    
    # ===== LOGGING =====
    
    def log(self, message: str, data: Optional[Any] = None):
        """Bilgi logla"""
        prefix = f"[{self.module_name}]"
        if data:
            logger.info(f"{prefix} {message}: {data}")
        else:
            logger.info(f"{prefix} {message}")
    
    def warn(self, message: str, data: Optional[Any] = None):
        """Uyarı logla"""
        prefix = f"[{self.module_name}]"
        if data:
            logger.warning(f"{prefix} {message}: {data}")
        else:
            logger.warning(f"{prefix} {message}")
    
    def error(self, message: str, exception: Optional[Exception] = None):
        """Hata logla"""
        prefix = f"[{self.module_name}]"
        if exception:
            logger.error(f"{prefix} {message}: {exception}")
        else:
            logger.error(f"{prefix} {message}")
