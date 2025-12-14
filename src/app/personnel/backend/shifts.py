"""
Personnel Modülü - Vardiya İşlemleri
Personnel Module - Shift Operations
"""

from typing import List, Optional, Dict, Any
from datetime import datetime
import logging
from .database import get_personnel_db, ShiftType

logger = logging.getLogger(__name__)


class ShiftService:
    """Vardiya yönetim servisi"""
    
    def __init__(self):
        self.db = get_personnel_db()
    
    def has_overlap(self, employee_id: int, date: str, start_time: str, end_time: str) -> bool:
        """Vardiya çakışması kontrolü"""
        try:
            query = '''
                SELECT 1 FROM shifts
                WHERE employeeId = ? AND date = ?
                  AND NOT (endTime <= ? OR startTime >= ?)
                LIMIT 1
            '''
            result = self.db.execute(query, (employee_id, date, start_time, end_time))
            return len(result) > 0
        except Exception as e:
            logger.error(f"❌ Overlap check failed: {e}")
            raise
    
    def get_all(self, employee_id: Optional[int] = None, date: Optional[str] = None) -> List[Dict]:
        """Tüm vardiyaları getir"""
        try:
            query = 'SELECT * FROM shifts WHERE 1=1'
            params = []
            
            if employee_id:
                query += ' AND employeeId = ?'
                params.append(employee_id)
            
            if date:
                query += ' AND date = ?'
                params.append(date)
            
            query += ' ORDER BY date DESC, startTime DESC'
            
            return self.db.execute(query, tuple(params))
        except Exception as e:
            logger.error(f"❌ Get shifts failed: {e}")
            raise
    
    def get_by_id(self, shift_id: int) -> Optional[Dict]:
        """ID ile vardiya getir"""
        try:
            return self.db.execute_one('SELECT * FROM shifts WHERE id = ?', (shift_id,))
        except Exception as e:
            logger.error(f"❌ Get shift failed: {e}")
            raise
    
    def create(self, data: Dict[str, Any]) -> Dict:
        """Vardiya oluştur"""
        try:
            employee_id = data.get('employeeId')
            date = data.get('date')
            start_time = data.get('startTime')
            end_time = data.get('endTime')
            
            # Çakışma kontrolü
            if self.has_overlap(employee_id, date, start_time, end_time):
                raise ValueError('SHIFT_OVERLAP')
            
            shift_data = {
                'employeeId': employee_id,
                'date': date,
                'startTime': start_time,
                'endTime': end_time,
                'type': data.get('type', ShiftType.CUSTOM),
                'notes': data.get('notes'),
            }
            
            shift_id = self.db.insert('shifts', shift_data)
            logger.info(f"✅ Shift created: {shift_id}")
            return self.get_by_id(shift_id)
        except Exception as e:
            logger.error(f"❌ Create shift failed: {e}")
            raise
    
    def update(self, shift_id: int, data: Dict[str, Any]) -> Dict:
        """Vardiya güncelle"""
        try:
            shift = self.get_by_id(shift_id)
            if not shift:
                raise ValueError('Shift not found')
            
            update_data = {}
            allowed_fields = ['date', 'startTime', 'endTime', 'type', 'notes']
            
            for field in allowed_fields:
                if field in data:
                    update_data[field] = data[field]
            
            if update_data:
                update_data['updatedAt'] = datetime.now().isoformat()
                self.db.update('shifts', update_data, {'id': shift_id})
                logger.info(f"✅ Shift updated: {shift_id}")
            
            return self.get_by_id(shift_id)
        except Exception as e:
            logger.error(f"❌ Update shift failed: {e}")
            raise
    
    def delete(self, shift_id: int) -> bool:
        """Vardiya sil"""
        try:
            self.db.delete('shifts', {'id': shift_id})
            logger.info(f"✅ Shift deleted: {shift_id}")
            return True
        except Exception as e:
            logger.error(f"❌ Delete shift failed: {e}")
            raise
    
    def get_by_employee(self, employee_id: int, start_date: Optional[str] = None, 
                       end_date: Optional[str] = None) -> List[Dict]:
        """Çalışanın vardiyalarını getir"""
        try:
            query = 'SELECT * FROM shifts WHERE employeeId = ?'
            params = [employee_id]
            
            if start_date and end_date:
                query += ' AND date BETWEEN ? AND ?'
                params.extend([start_date, end_date])
            
            query += ' ORDER BY date ASC'
            
            return self.db.execute(query, tuple(params))
        except Exception as e:
            logger.error(f"❌ Get employee shifts failed: {e}")
            raise
    
    def create_from_preset(self, employee_id: int, date: str, preset: Dict[str, Any]) -> Dict:
        """Ön ayardan vardiya oluştur"""
        try:
            return self.create({
                'employeeId': employee_id,
                'date': date,
                'startTime': preset.get('startTime'),
                'endTime': preset.get('endTime'),
                'type': ShiftType.CUSTOM,
                'notes': preset.get('name', 'Preset'),
            })
        except Exception as e:
            logger.error(f"❌ Create shift from preset failed: {e}")
            raise
    
    def auto_plan(self, employees: List[Dict], dates: List[str], preset: Dict[str, Any]) -> Dict:
        """Otomatik vardiya planlaması"""
        try:
            created = []
            skipped = []
            
            for date in dates:
                for emp in employees:
                    employee_id = emp.get('id')
                    
                    if self.has_overlap(employee_id, date, preset.get('startTime'), preset.get('endTime')):
                        skipped.append({
                            'employeeId': employee_id,
                            'date': date,
                            'reason': 'overlap'
                        })
                        continue
                    
                    try:
                        shift = self.create_from_preset(employee_id, date, preset)
                        created.append(shift)
                    except Exception as e:
                        skipped.append({
                            'employeeId': employee_id,
                            'date': date,
                            'reason': str(e)
                        })
            
            return {'created': created, 'skipped': skipped}
        except Exception as e:
            logger.error(f"❌ Auto plan failed: {e}")
            raise


def get_shift_service() -> ShiftService:
    """Shift service singleton'ı getir"""
    if not hasattr(get_shift_service, '_instance'):
        get_shift_service._instance = ShiftService()
    return get_shift_service._instance
