import os
import httpx
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify

# Blueprint tanımı (FastAPI'daki APIRouter gibi)
dashboard_bp = Blueprint('dashboard', __name__, url_prefix='/api/dashboard')

# Docker internal URLs
SALES = os.getenv("SALES_SERVICE_URL", "http://backend:5003")
INVENTORY = os.getenv("INVENTORY_SERVICE_URL", "http://backend:5002")
PERSONNEL = os.getenv("PERSONNEL_SERVICE_URL", "http://backend:5000")
MAINT = os.getenv("MAINTENANCE_SERVICE_URL", "http://backend:5005")
ACCOUNTING = os.getenv("ACCOUNTING_SERVICE_URL", "http://backend:5001")

def _get_auth_headers():
    """Request header'ından token'ı alır."""
    auth = request.headers.get("Authorization")
    return {"Authorization": auth} if auth else {}

@dashboard_bp.route('/summary', methods=['GET'])
def dashboard_summary():
    # 1) Auth Kontrolü
    authorization = request.headers.get("Authorization")
    if not authorization or not authorization.startswith("Bearer "):
        return jsonify({"detail": "Not authenticated"}), 401

    headers = _get_auth_headers()
    
    # Flask route'ları varsayılan olarak senkrondur, httpx'in standart Client'ını kullanıyoruz
    with httpx.Client(timeout=5.0) as client:
        
        # 1) Personel stats
        personnel_stats = None
        try:
            r = client.get(f"{PERSONNEL}/api/personnel/employees/stats", headers=headers)
            if r.status_code == 200:
                personnel_stats = r.json()
        except Exception:
            personnel_stats = None

        # 2) Inventory kritik stok
        critical_stock_count = 0
        try:
            r = client.get(f"{INVENTORY}/inventory/products", headers=headers)
            if r.status_code == 200:
                products = r.json()
                for p in products:
                    qty = int(p.get("quantity", 0))
                    th = int(p.get("low_stock_threshold", 0))
                    if th > 0 and qty <= th:
                        critical_stock_count += 1
        except Exception:
            critical_stock_count = 0

        # 3) Maintenance bekleyen arıza
        pending_issues = 0
        try:
            r = client.get(f"{MAINT}/maintenance/issues?status=pending&limit=1", headers=headers)
            if r.status_code == 200:
                data = r.json()
                # Eğer data liste ise len(), dict ise total alanını al
                if isinstance(data, dict):
                    pending_issues = int(data.get("total", 0))
                elif isinstance(data, list):
                    pending_issues = len(data)
        except Exception:
            pending_issues = 0

        # 4) Satış aylık ciro
        monthly_revenue = 0
        try:
            r = client.get(f"{SALES}/api/sales?limit=200", headers=headers)
            if r.status_code == 200:
                sales = r.json()
                for s in sales:
                    monthly_revenue += float(s.get("grandTotal") or s.get("total") or 0)
        except Exception:
            monthly_revenue = 0

        # 5) Son aktiviteler
        recent_activity = []

    # Sonuç Dönüşü
    return jsonify({
        "kpis": {
            "monthlyRevenue": monthly_revenue,
            "activePersonnel": personnel_stats.get("active") if isinstance(personnel_stats, dict) else None,
            "totalPersonnel": personnel_stats.get("total") if isinstance(personnel_stats, dict) else None,
            "onShift": personnel_stats.get("onShift") if isinstance(personnel_stats, dict) else None,
            "onLeave": personnel_stats.get("onLeave") if isinstance(personnel_stats, dict) else None,
            "critical_stock_count": critical_stock_count,
            "pendingIssuesCount": pending_issues,
        },
        "recentActivity": recent_activity,
        "generatedAt": datetime.now(timezone.utc).isoformat()
    })