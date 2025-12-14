"""
Modül Başlatma Yardımcıları
Module Initialization and Registration Helpers
"""

import logging
from typing import Dict, Optional, Any
from .module_manager import get_module_manager

logger = logging.getLogger(__name__)


def register_module(module_name: str, config: Dict[str, Any]) -> Dict:
    """
    Modülü merkezi sisteme kaydet
    
    Args:
        module_name: Modül adı (e.g., 'personnel')
        config: Modül konfigürasyonu
            - displayName: Görünen ad
            - description: Açıklama
            - version: Versiyon
            - path: Modül yolu
            - icon: İkon emoji/adı
            - color: Brand rengi
            - databasePath: Modülün kendi DB dosya yolu
    
    Returns:
        Kayıtlı modül bilgileri
    
    Örnek:
    ```python
    register_module('personnel', {
        'displayName': 'Personel Yönetimi',
        'description': 'Çalışan yönetimi sistemi',
        'version': '1.0.0',
        'databasePath': 'backend/db/personnel.db',
        'icon': '👥',
        'color': '#3498db',
    })
    ```
    """
    try:
        manager = get_module_manager()
        module = manager.register_module(module_name, config)
        logger.info(f"✅ Module registered: {module_name}")
        return module
    except Exception as e:
        logger.error(f"❌ Module registration failed: {e}")
        raise


def create_module_relationship(source_module_name: str, target_module_name: str,
                               rel_type: str = 'depends_on',
                               metadata: Optional[Dict] = None) -> Dict:
    """
    Modüller arasında ilişki oluştur
    
    Args:
        source_module_name: Kaynak modül adı
        target_module_name: Hedef modül adı
        rel_type: İlişki türü
            - 'depends_on': Bağımlılık
            - 'provides': Hizmet sağla
            - 'consumes': Tüket
            - 'triggers': Tetikle
        metadata: Ek bilgiler
    
    Returns:
        Oluşturulan ilişki bilgileri
    
    Örnek:
    ```python
    create_module_relationship('personnel', 'accounting', 'depends_on')
    # Personel modülü muhasebe modülüne bağımlı
    ```
    """
    try:
        manager = get_module_manager()
        
        # Modülleri adla getir
        source = manager.get_module_by_name(source_module_name)
        target = manager.get_module_by_name(target_module_name)
        
        if not source:
            raise ValueError(f"Source module not found: {source_module_name}")
        if not target:
            raise ValueError(f"Target module not found: {target_module_name}")
        
        # İlişki oluştur
        relationship = manager.create_relationship(
            source['id'],
            target['id'],
            rel_type,
            metadata
        )
        
        logger.info(f"✅ Relationship created: {source_module_name} -{rel_type}-> {target_module_name}")
        return relationship
    except Exception as e:
        logger.error(f"❌ Relationship creation failed: {e}")
        raise


def initialize_system_settings(settings: Dict[str, str]) -> None:
    """
    Sistem ayarlarını başlat
    
    Args:
        settings: Ayarlar sözlüğü
            key: value şeklinde
    
    Örnek:
    ```python
    initialize_system_settings({
        'company_name': 'Heptalink A.Ş.',
        'timezone': 'Europe/Istanbul',
        'currency': 'TRY',
        'language': 'tr',
    })
    ```
    """
    try:
        manager = get_module_manager()
        
        for key, value in settings.items():
            manager.set_setting(key, value)
        
        logger.info(f"✅ System settings initialized: {len(settings)} settings")
    except Exception as e:
        logger.error(f"❌ Settings initialization failed: {e}")
        raise


def get_module_status(module_name: str) -> str:
    """Modül durumunu getir"""
    try:
        manager = get_module_manager()
        module = manager.get_module_by_name(module_name)
        return module['status'] if module else 'NOT_FOUND'
    except Exception as e:
        logger.error(f"❌ Status check failed: {e}")
        return 'ERROR'


def is_module_active(module_name: str) -> bool:
    """Modülün etkin olup olmadığını kontrol et"""
    return get_module_status(module_name) == 'ACTIVE'


def on_module_startup(module_name: str, config: Dict[str, Any]) -> None:
    """
    Modül başlatma sırasında çağrılacak fonksiyon
    
    Örnek (modules/__init__.py veya main.py):
    ```python
    from backend.core.system_init import on_module_startup
    
    # Uygulama başladığında bunu çalıştır
    on_module_startup('personnel', {
        'displayName': 'Personel Yönetimi',
        'description': 'Çalışan ve izin yönetimi',
        'version': '1.0.0',
        'databasePath': 'backend/db/personnel.db',
    })
    ```
    """
    try:
        logger.info(f"🚀 Initializing module: {module_name}")
        
        # Modülü kaydet
        register_module(module_name, config)
        
        # Sistem ayarlarını kontrol et, yoksa oluştur
        manager = get_module_manager()
        default_settings = {
            'company_name': 'Heptalink',
            'timezone': 'Europe/Istanbul',
            'currency': 'TRY',
            'language': 'tr',
        }
        
        for key, default_value in default_settings.items():
            if not manager.get_setting(key):
                manager.set_setting(key, default_value)
        
        logger.info(f"✅ Module {module_name} ready")
    except Exception as e:
        logger.error(f"❌ Module startup failed: {e}")
        raise


def get_system_info() -> Dict[str, Any]:
    """Sistem bilgilerini getir"""
    try:
        manager = get_module_manager()
        health = manager.get_system_health()
        return health
    except Exception as e:
        logger.error(f"❌ System info fetch failed: {e}")
        return {'status': 'error', 'message': str(e)}
