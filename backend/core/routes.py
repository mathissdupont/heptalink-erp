"""
Merkezi Sistem API Endpoints (Flask)
Central System REST API
"""

from flask import Blueprint, request, jsonify
from typing import Dict, Any
import logging
from .module_manager import get_module_manager

logger = logging.getLogger(__name__)

# Blueprint oluştur
system_bp = Blueprint('system', __name__, url_prefix='/api/system')
manager = get_module_manager()


# ===== MODÜLLER =====

@system_bp.route('/modules', methods=['GET'])
def list_modules():
    """Tüm modülleri listele"""
    try:
        active_only = request.args.get('activeOnly', 'false').lower() == 'true'
        modules = manager.get_all_modules(active_only)
        
        return jsonify({
            'success': True,
            'data': modules,
            'count': len(modules),
        }), 200
    except Exception as e:
        logger.error(f"❌ List modules failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/modules/<int:module_id>', methods=['PUT'])
def update_module(module_id: int):
    """Modülü güncelle"""
    try:
        data = request.get_json()
        status = data.get('status')
        
        if not status:
            return jsonify({'success': False, 'error': 'status required'}), 400
        
        module = manager.update_module_status(module_id, status)
        return jsonify({'success': True, 'data': module}), 200
    except Exception as e:
        logger.error(f"❌ Update module failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/modules/<int:module_id>', methods=['DELETE'])
def delete_module(module_id: int):
    """Modülü sil (CASCADE)"""
    try:
        manager.delete_module(module_id)
        return jsonify({'success': True, 'message': 'Module deleted'}), 200
    except Exception as e:
        logger.error(f"❌ Delete module failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== AYARLAR =====

@system_bp.route('/settings', methods=['GET'])
def list_settings():
    """Sistem ayarlarını getir"""
    try:
        key = request.args.get('key')
        
        if key:
            # Spesifik ayarı getir
            value = manager.get_setting(key)
            if value is None:
                return jsonify({'success': False, 'error': 'Setting not found'}), 404
            return jsonify({'success': True, 'data': {'key': key, 'value': value}}), 200
        else:
            # Tüm ayarları getir
            settings = manager.get_all_settings()
            return jsonify({'success': True, 'data': settings}), 200
    except Exception as e:
        logger.error(f"❌ List settings failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/settings', methods=['PUT'])
def update_setting():
    """Ayarı güncelle"""
    try:
        data = request.get_json()
        key = data.get('key')
        value = data.get('value')
        
        if not key or value is None:
            return jsonify({'success': False, 'error': 'key and value required'}), 400
        
        result = manager.set_setting(key, value)
        return jsonify({'success': True, 'data': result}), 200
    except Exception as e:
        logger.error(f"❌ Update setting failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== OLAYLAR =====

@system_bp.route('/events', methods=['GET'])
def list_events():
    """Bekleyen olayları getir"""
    try:
        module_id = request.args.get('moduleId', type=int)
        events = manager.get_pending_events(module_id)
        
        return jsonify({
            'success': True,
            'data': events,
            'count': len(events),
        }), 200
    except Exception as e:
        logger.error(f"❌ List events failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/events', methods=['POST'])
def publish_event():
    """Olay yayımla"""
    try:
        data = request.get_json()
        source_module_id = data.get('sourceModuleId')
        event_type = data.get('eventType')
        event_data = data.get('eventData', {})
        target_module_id = data.get('targetModuleId')
        
        if not source_module_id or not event_type:
            return jsonify({'success': False, 'error': 'sourceModuleId and eventType required'}), 400
        
        event = manager.publish_event(source_module_id, event_type, event_data, target_module_id)
        return jsonify({'success': True, 'data': event}), 201
    except Exception as e:
        logger.error(f"❌ Publish event failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/events/<int:event_id>', methods=['PUT'])
def mark_event_processed(event_id: int):
    """Olayı işlenmiş olarak işaretle"""
    try:
        event = manager.mark_event_processed(event_id)
        return jsonify({'success': True, 'data': event}), 200
    except Exception as e:
        logger.error(f"❌ Mark event processed failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/events/history', methods=['GET'])
def event_history():
    """Olay geçmişini getir"""
    try:
        module_id = request.args.get('moduleId', type=int)
        limit = request.args.get('limit', 100, type=int)
        
        events = manager.get_event_history(module_id, limit)
        return jsonify({'success': True, 'data': events, 'count': len(events)}), 200
    except Exception as e:
        logger.error(f"❌ Event history failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== BAĞIMLILILIKLAR =====

@system_bp.route('/relationships', methods=['GET'])
def list_relationships():
    """Modül ilişkilerini getir"""
    try:
        module_id = request.args.get('moduleId', type=int)
        direction = request.args.get('direction', 'both')
        
        if not module_id:
            return jsonify({'success': False, 'error': 'moduleId required'}), 400
        
        relationships = manager.get_module_relationships(module_id, direction)
        return jsonify({'success': True, 'data': relationships}), 200
    except Exception as e:
        logger.error(f"❌ List relationships failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/relationships', methods=['POST'])
def create_relationship():
    """İlişki oluştur"""
    try:
        data = request.get_json()
        source_module_id = data.get('sourceModuleId')
        target_module_id = data.get('targetModuleId')
        rel_type = data.get('type')
        metadata = data.get('metadata')
        
        if not source_module_id or not target_module_id or not rel_type:
            return jsonify({'success': False, 'error': 'sourceModuleId, targetModuleId, type required'}), 400
        
        relationship = manager.create_relationship(source_module_id, target_module_id, rel_type, metadata)
        return jsonify({'success': True, 'data': relationship}), 201
    except Exception as e:
        logger.error(f"❌ Create relationship failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/relationships', methods=['DELETE'])
def delete_relationship():
    """İlişki sil"""
    try:
        data = request.get_json()
        source_module_id = data.get('sourceModuleId')
        target_module_id = data.get('targetModuleId')
        
        if not source_module_id or not target_module_id:
            return jsonify({'success': False, 'error': 'sourceModuleId and targetModuleId required'}), 400
        
        manager.delete_relationship(source_module_id, target_module_id)
        return jsonify({'success': True, 'message': 'Relationship deleted'}), 200
    except Exception as e:
        logger.error(f"❌ Delete relationship failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== CROSS-MODULE REFERANSLARI =====

@system_bp.route('/cross-refs', methods=['GET'])
def list_cross_refs():
    """Cross-module referanslarını getir"""
    try:
        source_module = request.args.get('sourceModule')
        source_id = request.args.get('sourceId')
        target_module = request.args.get('targetModule')
        target_id = request.args.get('targetId')
        
        if source_module and source_id:
            # Çıkış referanslarını getir
            refs = manager.get_cross_refs(source_module, source_id)
        elif target_module and target_id:
            # Giriş referanslarını getir
            refs = manager.get_reverse_cross_refs(target_module, target_id)
        else:
            return jsonify({'success': False, 'error': 'sourceModule+sourceId or targetModule+targetId required'}), 400
        
        return jsonify({'success': True, 'data': refs}), 200
    except Exception as e:
        logger.error(f"❌ List cross-refs failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/cross-refs', methods=['POST'])
def create_cross_ref():
    """Cross-module referansı oluştur"""
    try:
        data = request.get_json()
        source_module = data.get('sourceModule')
        target_module = data.get('targetModule')
        source_id = data.get('sourceId')
        target_id = data.get('targetId')
        ref_type = data.get('refType', 'related_to')
        metadata = data.get('metadata')
        
        if not all([source_module, target_module, source_id, target_id]):
            return jsonify({'success': False, 'error': 'All fields required'}), 400
        
        ref = manager.create_cross_ref(source_module, target_module, source_id, target_id, ref_type, metadata)
        return jsonify({'success': True, 'data': ref}), 201
    except Exception as e:
        logger.error(f"❌ Create cross-ref failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/cross-refs', methods=['DELETE'])
def delete_cross_ref():
    """Cross-module referansı sil"""
    try:
        data = request.get_json()
        source_module = data.get('sourceModule')
        source_id = data.get('sourceId')
        target_module = data.get('targetModule')
        target_id = data.get('targetId')
        
        if not all([source_module, source_id, target_module, target_id]):
            return jsonify({'success': False, 'error': 'All fields required'}), 400
        
        manager.delete_cross_ref(source_module, source_id, target_module, target_id)
        return jsonify({'success': True, 'message': 'Cross-ref deleted'}), 200
    except Exception as e:
        logger.error(f"❌ Delete cross-ref failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ===== SİSTEM SAĞLIĞI =====

@system_bp.route('/health', methods=['GET'])
def system_health():
    """Sistem sağlığını kontrol et"""
    try:
        health = manager.get_system_health()
        return jsonify({'success': True, 'data': health}), 200
    except Exception as e:
        logger.error(f"❌ Health check failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500
