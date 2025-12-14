"""
Merkezi Sistem - __init__.py
Tüm core modüllerini export et
"""

from .database import get_core_db, CoreDB
from .module_manager import get_module_manager, ModuleManager
from .module_integration import ModuleIntegration
from .system_init import (
    register_module,
    create_module_relationship,
    initialize_system_settings,
    on_module_startup,
    get_system_info,
)
from .routes import system_bp

__all__ = [
    'get_core_db',
    'CoreDB',
    'get_module_manager',
    'ModuleManager',
    'ModuleIntegration',
    'register_module',
    'create_module_relationship',
    'initialize_system_settings',
    'on_module_startup',
    'get_system_info',
    'system_bp',
]
