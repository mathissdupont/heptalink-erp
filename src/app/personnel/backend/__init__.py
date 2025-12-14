"""
Personnel Module - Initialization
Personnel Modülü - Başlatma
"""

import logging
from .routes import personnel_bp
from .database import get_personnel_db
from .employees import get_employee_service
from .shifts import get_shift_service
from .leaves import get_leave_service
from .shift_presets import get_shift_preset_service

logger = logging.getLogger(__name__)


def init_personnel_module(app, module_manager=None):
    """
    Personnel modülünü başlat
    Initialize personnel module
    """
    try:
        # Blueprint'ı Flask uygulamasına kaydet
        app.register_blueprint(personnel_bp)
        logger.info("✅ Personnel Blueprint registered")
        
        # Veritabanını başlat
        db = get_personnel_db()
        logger.info(f"✅ Personnel Database initialized at {db.db_path}")
        
        # Hizmetleri başlat
        employee_svc = get_employee_service()
        shift_svc = get_shift_service()
        leave_svc = get_leave_service()
        preset_svc = get_shift_preset_service()
        
        logger.info("✅ Personnel Services initialized:")
        logger.info("   - EmployeeService")
        logger.info("   - ShiftService")
        logger.info("   - LeaveService")
        logger.info("   - ShiftPresetService")
        
        # Central sistem'e modülü kaydet (varsa)
        if module_manager:
            try:
                # register_module çağırma, sadece başlat
                logger.info("ℹ️ Personnel Module ready for integration")
            except Exception as e:
                logger.warning(f"⚠️ Central system integration: {e}")
        
        return True
        
    except Exception as e:
        logger.error(f"❌ Failed to initialize Personnel Module: {e}")
        raise


def cleanup_personnel_module():
    """
    Personnel modülünü temizle
    Clean up personnel module resources
    """
    try:
        db = get_personnel_db()
        if db._connection:
            db._connection.close()
            logger.info("✅ Personnel Database connection closed")
    except Exception as e:
        logger.error(f"❌ Error cleaning up Personnel Module: {e}")


# Modül API'si
__all__ = [
    'personnel_bp',
    'init_personnel_module',
    'cleanup_personnel_module',
    'get_employee_service',
    'get_shift_service',
    'get_leave_service',
    'get_shift_preset_service',
]
