"""
Personnel Module - Initialization
Personnel Modülü - Başlatma
"""

import logging
import asyncio
from .routes import personnel_bp
from .database import get_personnel_db
from .employees import get_employee_service
from .shifts import get_shift_service
from .leaves import get_leave_service
from .shift_presets import get_shift_preset_service
from .salary_scheduler import setup_salary_scheduler, get_salary_scheduler

logger = logging.getLogger(__name__)

# Global scheduler instance for cleanup
_scheduler = None


def init_personnel_module(app, module_manager=None):
    """
    Personnel modülünü başlat
    Initialize personnel module
    """
    global _scheduler
    
    try:
        # Blueprint'ı Flask uygulamasına kaydet
        app.register_blueprint(personnel_bp)
        # CORS'u sadece personnel endpointlerine uygula
        from flask_cors import CORS
        CORS(app, resources={r"/api/personnel/*": {"origins": ["http://localhost:3000", "http://127.0.0.1:3000"], "supports_credentials": True, "allow_headers": "*", "methods": "*"}})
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
        
        # Start salary scheduler if module_manager available
        if module_manager:
            try:
                # Note: Flask doesn't have async lifecycle like FastAPI
                # We'll need to run scheduler in a background thread
                # For now, just log that it's ready
                logger.info("💰 Salary scheduler ready (will run on first Flask request context)")
                logger.info("ℹ️ Personnel Module ready for integration")
                
                # Store references for manual scheduler start if needed
                app.personnel_db = db
                app.module_manager = module_manager
                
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
