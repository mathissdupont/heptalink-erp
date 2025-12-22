"""
Personnel Modülü - Flask Routes
Personnel Module - REST API Endpoints
"""

from flask import Blueprint, request, jsonify
from flask_cors import CORS
import logging
from datetime import datetime
from .employees import get_employee_service
from .shifts import get_shift_service
from .leaves import get_leave_service
from .shift_presets import get_shift_preset_service
from backend.core.module_manager import get_module_manager
from .auth_deps_flask import require_role

logger = logging.getLogger(__name__)

personnel_bp = Blueprint('personnel', __name__, url_prefix='/api/personnel')
CORS(personnel_bp, origins=["http://localhost:3000", "http://127.0.0.1:3000"], supports_credentials=True)

# Service instances
employee_service = get_employee_service()
shift_service = get_shift_service()
leave_service = get_leave_service()
preset_service = get_shift_preset_service()

_manager = get_module_manager()
_personnel = _manager.get_module_by_name('personnel') if _manager else None
_accounting = _manager.get_module_by_name('accounting') if _manager else None
PERSONNEL_MODULE_ID = _personnel['id'] if _personnel else None
ACCOUNTING_MODULE_ID = _accounting['id'] if _accounting else None


# ===== ÇALIŞANLAR =====

@personnel_bp.route('/employees', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def list_employees():
    """Tüm çalışanları listele"""
    try:
        status = request.args.get('status')
        department = request.args.get('department')
        
        employees = employee_service.get_all(status=status, department=department)
        
        return jsonify({
            'success': True,
            'data': employees,
            'count': len(employees),
        }), 200
    except Exception as e:
        logger.error(f"❌ List employees failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/employees/<int:employee_id>', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def get_employee(employee_id: int):
    """Çalışanı getir"""
    try:
        employee = employee_service.get_by_id(employee_id)
        
        if not employee:
            return jsonify({'success': False, 'error': 'Employee not found'}), 404
        
        return jsonify({'success': True, 'data': employee}), 200
    except Exception as e:
        logger.error(f"❌ Get employee failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/employees', methods=['POST'])
@require_role(["manager", "admin"])
def create_employee():
    """Yeni çalışan oluştur"""
    try:
        data = request.get_json() or {}

        if not data.get('firstName') or not data.get('lastName') or not data.get('email'):
            return jsonify({'success': False, 'error': 'Missing required fields'}), 400

        # default role
        if 'role' not in data or not data.get('role'):
            data['role'] = 'employee'

        employee = employee_service.create(data)
        return jsonify({'success': True, 'data': employee}), 201

    except ValueError as e:
        logger.error(f"❌ Create employee failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400
    except Exception as e:
        logger.error(f"❌ Create employee failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/employees/<int:employee_id>', methods=['PUT'])
@require_role(["manager", "admin"])
def update_employee(employee_id: int):
    """Çalışanı güncelle"""
    try:
        data = request.get_json()
        # TODO: If user update endpoint exists, allow updating 'role' field
        if 'role' not in data:
            data['role'] = 'employee'
        employee = employee_service.update(employee_id, data)
        return jsonify({'success': True, 'data': employee}), 200
    except ValueError as e:
        logger.error(f"❌ Update employee failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400
    except Exception as e:
        logger.error(f"❌ Update employee failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/employees/<int:employee_id>', methods=['DELETE'])
@require_role(["admin"])
def delete_employee(employee_id: int):
    """Çalışanı sil"""
    try:
        employee_service.delete(employee_id)
        return jsonify({'success': True, 'message': 'Employee deleted'}), 200
    except Exception as e:
        logger.error(f"❌ Delete employee failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/employees/stats', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def get_employee_stats():
    """Çalışan istatistikleri"""
    try:
        stats = employee_service.get_stats()
        return jsonify({'success': True, 'data': stats}), 200
    except Exception as e:
        logger.error(f"❌ Get stats failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== VARDIYALAR =====

@personnel_bp.route('/shifts', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def list_shifts():
    """Tüm vardiyaları listele (opsiyonel filtrelerle)"""
    try:
        employee_id = request.args.get('employeeId', type=int)
        date = request.args.get('date')
        start_date = request.args.get('startDate')
        end_date = request.args.get('endDate')

        shifts = shift_service.get_all(
            employee_id=employee_id,
            date=date,
            start_date=start_date,
            end_date=end_date,
        )

        return jsonify({
            'success': True,
            'data': shifts,
            'count': len(shifts),
        }), 200
    except Exception as e:
        logger.error(f"❌ List shifts failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/shifts/<int:shift_id>', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def get_shift(shift_id: int):
    """Vardiyayı getir"""
    try:
        shift = shift_service.get_by_id(shift_id)
        
        if not shift:
            return jsonify({'success': False, 'error': 'Shift not found'}), 404
        
        return jsonify({'success': True, 'data': shift}), 200
    except Exception as e:
        logger.error(f"❌ Get shift failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/shifts', methods=['POST'])
@require_role(["manager", "admin"])
def create_shift():
    """Vardiya oluştur"""
    try:
        data = request.get_json()
        
        if not data.get('employeeId') or not data.get('date') or not data.get('startTime') or not data.get('endTime'):
            return jsonify({'success': False, 'error': 'Missing required fields'}), 400
        
        shift = shift_service.create(data)
        return jsonify({'success': True, 'data': shift}), 201
    except ValueError as e:
        if str(e) == 'SHIFT_OVERLAP':
            return jsonify({'success': False, 'error': 'Shift overlap detected'}), 409
        return jsonify({'success': False, 'error': str(e)}), 400
    except Exception as e:
        logger.error(f"❌ Create shift failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/shifts/auto-plan', methods=['POST'])
@require_role(["manager", "admin"])
def auto_plan_shifts():
    """Ön ayar ile belirtilen tarih aralığında otomatik vardiya planla."""
    try:
        data = request.get_json() or {}
        preset_id = data.get('presetId')
        start_date = data.get('startDate')
        end_date = data.get('endDate')
        only_shift_workers = bool(data.get('onlyShiftWorkers', False))

        if not preset_id or not start_date or not end_date:
            return jsonify({'success': False, 'error': 'Missing required fields'}), 400

        preset = preset_service.get_by_id(int(preset_id))
        if not preset:
            return jsonify({'success': False, 'error': 'Preset not found'}), 404

        # Build inclusive date range
        from datetime import datetime, timedelta

        start_dt = datetime.fromisoformat(start_date).date()
        end_dt = datetime.fromisoformat(end_date).date()
        if end_dt < start_dt:
            return jsonify({'success': False, 'error': 'Invalid date range'}), 400

        dates = []
        cur = start_dt
        while cur <= end_dt:
            dates.append(cur.isoformat())
            cur += timedelta(days=1)

        employees = employee_service.get_all(status='ACTIVE')
        if only_shift_workers:
            employees = [e for e in employees if int(e.get('isShiftWorker') or 0) == 1]

        result = shift_service.auto_plan(employees=employees, dates=dates, preset=preset)
        created = result.get('created') or []
        skipped = result.get('skipped') or []

        return jsonify({
            'success': True,
            'data': {
                'created': len(created),
                'skipped': len(skipped),
            }
        }), 200
    except ValueError as e:
        # datetime.fromisoformat errors
        return jsonify({'success': False, 'error': str(e)}), 400
    except Exception as e:
        logger.error(f"❌ Auto plan shifts failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/shifts/<int:shift_id>', methods=['PUT'])
@require_role(["manager", "admin"])
def update_shift(shift_id: int):
    """Vardiyayı güncelle"""
    try:
        data = request.get_json()
        
        shift = shift_service.update(shift_id, data)
        return jsonify({'success': True, 'data': shift}), 200
    except Exception as e:
        logger.error(f"❌ Update shift failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/shifts/<int:shift_id>', methods=['DELETE'])
@require_role(["manager", "admin"])
def delete_shift(shift_id: int):
    """Vardiyayı sil"""
    try:
        shift_service.delete(shift_id)
        return jsonify({'success': True, 'message': 'Shift deleted'}), 200
    except Exception as e:
        logger.error(f"❌ Delete shift failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== BORDRO =====

@personnel_bp.route('/payroll', methods=['POST'])
@require_role(["manager", "admin"])
def post_payroll():
    """Bordro yayınla ve accounting'e gider olarak bildir."""
    try:
        data = request.get_json() or {}
        payroll_id = data.get('payrollId') or f"PR-{int(datetime.utcnow().timestamp())}"
        period = data.get('period') or datetime.utcnow().strftime('%Y-%m')
        employees = data.get('employees') or []

        total_cost = 0.0
        for emp in employees:
            total_cost += float(emp.get('employerCost') or emp.get('gross') or 0)

        if PERSONNEL_MODULE_ID:
            try:
                _manager.publish_event(
                    source_module_id=PERSONNEL_MODULE_ID,
                    event_type='personnel.payroll_posted',
                    event_data={
                        'payrollId': payroll_id,
                        'period': period,
                        'employees': employees,
                        'totalCost': total_cost,
                        'postedAt': datetime.utcnow().isoformat(),
                    },
                    target_module_id=ACCOUNTING_MODULE_ID,
                )
            except Exception as exc:
                logger.warning(f"Payroll event publish failed: {exc}")

        return jsonify({'success': True, 'data': {'payrollId': payroll_id, 'totalCost': total_cost}}), 201
    except Exception as e:
        logger.error(f"❌ Payroll post failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== İZİNLER =====

@personnel_bp.route('/leaves', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def list_leaves():
    """Tüm izinleri listele"""
    try:
        employee_id = request.args.get('employeeId', type=int)
        status = request.args.get('status')
        
        leaves = leave_service.get_all(employee_id=employee_id, status=status)
        
        return jsonify({
            'success': True,
            'data': leaves,
            'count': len(leaves),
        }), 200
    except Exception as e:
        logger.error(f"❌ List leaves failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/leaves/<int:leave_id>', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def get_leave(leave_id: int):
    """İzni getir"""
    try:
        leave = leave_service.get_by_id(leave_id)
        
        if not leave:
            return jsonify({'success': False, 'error': 'Leave not found'}), 404
        
        return jsonify({'success': True, 'data': leave}), 200
    except Exception as e:
        logger.error(f"❌ Get leave failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/leaves', methods=['POST'])
@require_role(["employee", "manager", "admin"])
def create_leave():
    """İzin talebi oluştur"""
    try:
        data = request.get_json()
        
        if not data.get('employeeId') or not data.get('startDate') or not data.get('endDate') or not data.get('type'):
            return jsonify({'success': False, 'error': 'Missing required fields'}), 400
        
        leave = leave_service.create(data)
        return jsonify({'success': True, 'data': leave}), 201
    except Exception as e:
        logger.error(f"❌ Create leave failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/leaves/<int:leave_id>', methods=['PUT'])
@require_role(["manager", "admin"])
def update_leave_status(leave_id: int):
    """İzin durumunu güncelle"""
    try:
        data = request.get_json()
        status = data.get('status')
        approved_by = data.get('approvedBy')
        
        if not status:
            return jsonify({'success': False, 'error': 'Status required'}), 400
        
        leave = leave_service.update_status(leave_id, status, approved_by)
        return jsonify({'success': True, 'data': leave}), 200
    except Exception as e:
        logger.error(f"❌ Update leave failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/leaves/<int:leave_id>', methods=['DELETE'])
@require_role(["admin"])
def delete_leave(leave_id: int):
    """İzni sil"""
    try:
        leave_service.delete(leave_id)
        return jsonify({'success': True, 'message': 'Leave deleted'}), 200
    except Exception as e:
        logger.error(f"❌ Delete leave failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/leaves/pending', methods=['GET'])
@require_role(["manager", "admin"])
def get_pending_leaves():
    """Bekleyen izinleri getir"""
    try:
        leaves = leave_service.get_pending()
        return jsonify({'success': True, 'data': leaves, 'count': len(leaves)}), 200
    except Exception as e:
        logger.error(f"❌ Get pending leaves failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== SHIFT ÖN AYARLARI =====
@personnel_bp.route('/presets', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def list_presets():
    """Tüm ön ayarları listele"""
    try:
        active_only = request.args.get('activeOnly', 'false').lower() == 'true'
        
        presets = preset_service.get_all(active_only=active_only)
        
        return jsonify({
            'success': True,
            'data': presets,
            'count': len(presets),
        }), 200
    except Exception as e:
        logger.error(f"❌ List presets failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@personnel_bp.route('/presets/<int:preset_id>', methods=['GET'])
@require_role(["employee", "manager", "admin"])
def get_preset(preset_id: int):
    """Ön ayarı getir"""
    try:
        preset = preset_service.get_by_id(preset_id)
        
        if not preset:
            return jsonify({'success': False, 'error': 'Preset not found'}), 404
        
        return jsonify({'success': True, 'data': preset}), 200
    except Exception as e:
        logger.error(f"❌ Get preset failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/presets', methods=['POST'])
@require_role(["manager", "admin"])
def create_preset():
    """Ön ayar oluştur"""
    try:
        data = request.get_json()
        
        if not data.get('name') or not data.get('startTime') or not data.get('endTime'):
            return jsonify({'success': False, 'error': 'Missing required fields'}), 400
        
        preset = preset_service.create(data)
        return jsonify({'success': True, 'data': preset}), 201
    except Exception as e:
        logger.error(f"❌ Create preset failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/presets/<int:preset_id>', methods=['PUT'])
@require_role(["manager", "admin"])
def update_preset(preset_id: int):
    """Ön ayarı güncelle"""
    try:
        data = request.get_json()
        
        preset = preset_service.update(preset_id, data)
        return jsonify({'success': True, 'data': preset}), 200
    except Exception as e:
        logger.error(f"❌ Update preset failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/presets/<int:preset_id>', methods=['DELETE'])
@require_role(["manager", "admin"])
def delete_preset(preset_id: int):
    """Ön ayarı sil"""
    try:
        preset_service.delete(preset_id)
        return jsonify({'success': True, 'message': 'Preset deleted'}), 200
    except Exception as e:
        logger.error(f"❌ Delete preset failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@personnel_bp.route('/presets/<int:preset_id>/toggle', methods=['POST'])
@require_role(["manager", "admin"])
def toggle_preset(preset_id: int):
    """Ön ayarın aktifliğini aç/kapat"""
    try:
        preset = preset_service.toggle_active(preset_id)
        return jsonify({'success': True, 'data': preset}), 200
    except Exception as e:
        logger.error(f"❌ Toggle preset failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500
