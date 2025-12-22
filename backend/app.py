"""
Heptalink ERP - Merkezi Backend
Flask Uygulaması
"""

from flask import Flask, jsonify, request, redirect
import logging
import os
from pathlib import Path
from flask_cors import CORS, cross_origin

# Flask uygulaması oluştur
app = Flask(__name__)
app.config['JSON_SORT_KEYS'] = False
CORS(app, resources={
    r"/api/*": {
        "origins": [
            "http://localhost:3000", 
            "http://localhost:3001",
            "http://127.0.0.1:3000",
            "http://frontend:3000"  # Docker container
        ],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
    }
})


#Quality modülü için proxy route ekle

QUALITY_API_URL = (
    os.environ.get("QUALITY_SERVICE_URL")
    or os.environ.get("QUALITY_API_URL")
    or "http://localhost:5004"
)
@app.route('/api/quality/<path:path>', methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"])
def proxy_quality(path):
    """Kalite modülü isteklerini yönlendirir"""
    url = f"{QUALITY_API_URL}/api/quality/{path}"
    method = request.method
    headers = {key: value for key, value in request.headers if key.lower() != 'host'}
    data = request.get_data()
    params = request.args.to_dict()
    
    try:
        resp = requests.request(method, url, headers=headers, params=params, data=data, stream=True)
        return Response(stream_with_context(resp.iter_content(chunk_size=1024)),
                        status=resp.status_code,
                        content_type=resp.headers.get('content-type', 'application/json'))
    except Exception as e:
        logger.error(f"Quality proxy error: {e}")
        return jsonify({'success': False, 'error': 'Quality service unreachable'}), 502

# --- PERSONNEL ROOT SHORTCUTS (for legacy frontend calls) ---

@app.route('/employees', methods=["GET", "POST"])
@cross_origin(origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://frontend:3000"],
              methods=["GET", "POST"],
              allow_headers=["Content-Type", "Authorization"])
def employees_root():
    # GET/POST /employees -> /api/personnel/employees
    if request.method == "GET":
        return redirect("/api/personnel/employees", code=307)
    if request.method == "POST":
        return redirect("/api/personnel/employees", code=307)


@app.route('/employees/<int:employee_id>', methods=["GET", "PUT", "DELETE"])
@cross_origin(origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://frontend:3000"],
              methods=["GET", "PUT", "DELETE"],
              allow_headers=["Content-Type", "Authorization"])
def employee_id_root(employee_id):
    # /employees/<id> -> /api/personnel/employees/<id>
    return redirect(f"/api/personnel/employees/{employee_id}", code=307)


@app.route('/employees/stats', methods=["GET"])
@cross_origin(origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://frontend:3000"],
              methods=["GET"],
              allow_headers=["Content-Type", "Authorization"])
def employees_stats_root():
    return redirect("/api/personnel/employees/stats", code=307)


@app.route('/leaves', methods=["GET", "POST"])
@cross_origin(origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://frontend:3000"],
              methods=["GET", "POST"],
              allow_headers=["Content-Type", "Authorization"])
def leaves_root():
    if request.method == "GET":
        return redirect("/api/personnel/leaves", code=307)
    if request.method == "POST":
        return redirect("/api/personnel/leaves", code=307)


@app.route('/presets', methods=["GET", "POST"])
@cross_origin(origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://frontend:3000"],
              methods=["GET", "POST"],
              allow_headers=["Content-Type", "Authorization"])
def presets_root():
    if request.method == "GET":
        return redirect("/api/personnel/presets", code=307)
    if request.method == "POST":
        return redirect("/api/personnel/presets", code=307)

# Logging ayarla
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)



# Merkezi sistem route'larını register et
from backend.core import system_bp, get_module_manager
app.register_blueprint(system_bp)

try:
    # Legacy import path when running with backend/ on PYTHONPATH
    from routers.dashboard import dashboard_bp
except ModuleNotFoundError:
    # Normal package import when running from repo root
    from backend.routers.dashboard import dashboard_bp

app.register_blueprint(dashboard_bp)


# Personnel modülünü register et
try:
    from src.app.personnel.backend import init_personnel_module
    manager = get_module_manager()
    init_personnel_module(app, manager)
except ImportError as e:
    logger.warning(f"⚠️  Personnel module not available: {e}")
except Exception as e:
    logger.error(f"❌ Failed to initialize Personnel module: {e}")

# Inventory modülü için proxy route ekle
import requests
from flask import Response, stream_with_context

INVENTORY_API_URL = os.environ.get("INVENTORY_API_URL", "http://localhost:5002")

@app.route('/inventory/<path:path>', methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])
def proxy_inventory(path):
    """Tüm /inventory/* isteklerini FastAPI inventory servisine yönlendirir"""
    url = f"{INVENTORY_API_URL}/inventory/{path}"
    method = request.method
    headers = {key: value for key, value in request.headers if key.lower() != 'host'}
    data = request.get_data() if method in ["POST", "PUT", "PATCH"] else None
    params = request.args.to_dict()
    try:
        resp = requests.request(method, url, headers=headers, params=params, data=data, stream=True)
        return Response(stream_with_context(resp.iter_content(chunk_size=1024)),
                        status=resp.status_code,
                        content_type=resp.headers.get('content-type', 'application/json'))
    except Exception as e:
        logger.error(f"Inventory proxy error: {e}")
        return jsonify({'success': False, 'error': 'Inventory service unreachable'}), 502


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
