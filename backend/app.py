"""
Heptalink ERP - Merkezi Backend
Flask Uygulaması
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import logging
import os
from pathlib import Path

# Logging ayarla
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Flask uygulaması oluştur
app = Flask(__name__)
app.config['JSON_SORT_KEYS'] = False

# CORS etkinleştir (React frontend için)
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000", "http://localhost:3001"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
    }
})

# Merkezi sistem route'larını register et
from backend.core import system_bp, get_module_manager
app.register_blueprint(system_bp)

# Personnel modülünü register et
try:
    from src.app.personnel.backend import init_personnel_module
    manager = get_module_manager()
    init_personnel_module(app, manager)
except ImportError as e:
    logger.warning(f"⚠️  Personnel module not available: {e}")
except Exception as e:
    logger.error(f"❌ Failed to initialize Personnel module: {e}")


# ===== HEALTH CHECK =====

@app.route('/', methods=['GET'])
def root():
    """Root endpoint - API info"""
    return jsonify({
        'service': 'heptalink-central-backend',
        'version': '1.0.0',
        'status': 'running',
        'endpoints': {
            'health': '/health',
            'api_health': '/api/health',
            'personnel': '/api/personnel',
            'docs': 'See individual module services'
        }
    }), 200


@app.route('/health', methods=['GET'])
def health():
    """Basit health check"""
    return jsonify({'status': 'ok', 'service': 'heptalink-central-backend'}), 200


@app.route('/api/health', methods=['GET'])
def api_health():
    """API health check"""
    from backend.core import get_module_manager
    try:
        manager = get_module_manager()
        health = manager.get_system_health()
        return jsonify({'success': True, 'data': health}), 200
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== ERROR HANDLERS =====

@app.errorhandler(404)
def not_found(error):
    return jsonify({'success': False, 'error': 'Not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    logger.error(f"Internal error: {error}")
    return jsonify({'success': False, 'error': 'Internal server error'}), 500


@app.before_request
def log_request():
    """Her isteği logla"""
    if request.path.startswith('/api'):
        logger.debug(f"{request.method} {request.path}")


# ===== STARTUP =====

def initialize_system():
    """Sistemi başlat"""
    try:
        from backend.core import (
            on_module_startup,
            initialize_system_settings
        )
        
        logger.info("🚀 Initializing Heptalink ERP Central System...")
        
        # Sistem ayarlarını başlat
        initialize_system_settings({
            'company_name': 'Heptalink A.Ş.',
            'timezone': 'Europe/Istanbul',
            'currency': 'TRY',
            'language': 'tr',
            'max_event_history': '100',
        })
        
        logger.info("✅ Central system initialized")
    except Exception as e:
        logger.error(f"❌ Initialization failed: {e}")
        raise


if __name__ == '__main__':
    # Ortam değişkenlerini oku
    PORT = int(os.getenv('FLASK_PORT', 5000))
    DEBUG = os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    
    # Sistemi başlat
    initialize_system()

    # Entegrasyon bootstrap: modül registry + ilişkiler
    try:
        from backend.core.integration_bootstrap import bootstrap_modules
        bootstrap_modules()
    except Exception as e:
        logger.warning(f"⚠️ Integration bootstrap skipped: {e}")
    
    # Uygulamayı çalıştır
    logger.info(f"🚀 Starting Flask server on http://localhost:{PORT}")
    try:
        app.run(host='0.0.0.0', port=PORT, debug=DEBUG, use_reloader=False, threaded=True)
    except Exception as e:
        logger.error(f"❌ Flask server failed: {e}", exc_info=True)
        raise
