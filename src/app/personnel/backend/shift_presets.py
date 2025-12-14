"""
Personnel Modülü - Shift Ön Ayarları
Personnel Module - Shift Presets
"""

from typing import List, Optional, Dict, Any
from datetime import datetime
import logging
from .database import get_personnel_db

logger = logging.getLogger(__name__)


class ShiftPresetService:
    """Shift ön ayar yönetim servisi"""
    
    def __init__(self):
        self.db = get_personnel_db()
    
    def get_all(self, active_only: bool = False) -> List[Dict]:
        """Tüm ön ayarları getir"""
        try:
            query = 'SELECT * FROM shift_presets'
            
            if active_only:
                query += ' WHERE isActive = 1'
            
            query += ' ORDER BY name ASC'
            
            return self.db.execute(query)
        except Exception as e:
            logger.error(f"❌ Get presets failed: {e}")
            raise
    
    def get_by_id(self, preset_id: int) -> Optional[Dict]:
        """ID ile ön ayar getir"""
        try:
            return self.db.execute_one('SELECT * FROM shift_presets WHERE id = ?', (preset_id,))
        except Exception as e:
            logger.error(f"❌ Get preset failed: {e}")
            raise
    
    def create(self, data: Dict[str, Any]) -> Dict:
        """Yeni ön ayar oluştur"""
        try:
            preset_data = {
                'name': data.get('name'),
                'startTime': data.get('startTime'),
                'endTime': data.get('endTime'),
                'color': data.get('color', '#3B82F6'),
                'isActive': 1 if data.get('isActive', True) else 0,
            }
            
            preset_id = self.db.insert('shift_presets', preset_data)
            logger.info(f"✅ Shift preset created: {preset_id}")
            return self.get_by_id(preset_id)
        except Exception as e:
            logger.error(f"❌ Create preset failed: {e}")
            raise
    
    def update(self, preset_id: int, data: Dict[str, Any]) -> Dict:
        """Ön ayarı güncelle"""
        try:
            update_data = {}
            allowed_fields = ['name', 'startTime', 'endTime', 'color', 'isActive']
            
            for field in allowed_fields:
                if field in data:
                    if field == 'isActive':
                        update_data[field] = 1 if data[field] else 0
                    else:
                        update_data[field] = data[field]
            
            if update_data:
                update_data['updatedAt'] = datetime.now().isoformat()
                self.db.update('shift_presets', update_data, {'id': preset_id})
                logger.info(f"✅ Shift preset updated: {preset_id}")
            
            return self.get_by_id(preset_id)
        except Exception as e:
            logger.error(f"❌ Update preset failed: {e}")
            raise
    
    def delete(self, preset_id: int) -> bool:
        """Ön ayarı sil"""
        try:
            self.db.delete('shift_presets', {'id': preset_id})
            logger.info(f"✅ Shift preset deleted: {preset_id}")
            return True
        except Exception as e:
            logger.error(f"❌ Delete preset failed: {e}")
            raise
    
    def toggle_active(self, preset_id: int) -> Dict:
        """Ön ayarın aktifliğini aç/kapat"""
        try:
            preset = self.get_by_id(preset_id)
            if not preset:
                raise ValueError('Preset not found')
            
            new_active = 0 if preset['isActive'] else 1
            self.db.update('shift_presets', {'isActive': new_active}, {'id': preset_id})
            logger.info(f"✅ Preset {preset_id} toggled to {new_active}")
            return self.get_by_id(preset_id)
        except Exception as e:
            logger.error(f"❌ Toggle preset failed: {e}")
            raise


def get_shift_preset_service() -> ShiftPresetService:
    """ShiftPreset service singleton'ı getir"""
    if not hasattr(get_shift_preset_service, '_instance'):
        get_shift_preset_service._instance = ShiftPresetService()
    return get_shift_preset_service._instance
