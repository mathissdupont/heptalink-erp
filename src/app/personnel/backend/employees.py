"""
Personnel Modülü - Çalışan İşlemleri
Personnel Module - Employee Operations
"""

from typing import List, Optional, Dict, Any
from datetime import datetime
import logging
from .database import get_personnel_db, EmployeeStatus

logger = logging.getLogger(__name__)


class EmployeeService:
    """Çalışan yönetim servisi"""
    
    def __init__(self):
        self.db = get_personnel_db()
    
    def get_all(self, status: Optional[str] = None, department: Optional[str] = None) -> List[Dict]:
        """Tüm çalışanları getir"""
        try:
            query = 'SELECT * FROM employees WHERE 1=1'
            params = []
            
            if status:
                query += ' AND status = ?'
                params.append(status)
            
            if department:
                query += ' AND department = ?'
                params.append(department)
            
            query += ' ORDER BY createdAt DESC'
            
            return self.db.execute(query, tuple(params))
        except Exception as e:
            logger.error(f"❌ Get employees failed: {e}")
            raise
    
    def get_by_id(self, employee_id: int) -> Optional[Dict]:
        """ID ile çalışan getir"""
        try:
            return self.db.execute_one('SELECT * FROM employees WHERE id = ?', (employee_id,))
        except Exception as e:
            logger.error(f"❌ Get employee failed: {e}")
            raise
    
    def create(self, data: Dict[str, Any]) -> Dict:
        """Yeni çalışan oluştur"""
        try:
            # Email duplicate kontrolü
            existing = self.db.execute_one(
                'SELECT id FROM employees WHERE email = ?', 
                (data.get('email'),)
            )
            if existing:
                raise ValueError(f"Email '{data.get('email')}' zaten kullanımda")
            
            employee_data = {
                'firstName': data.get('firstName'),
                'lastName': data.get('lastName'),
                'email': data.get('email'),
                'phone': data.get('phone'),
                'department': data.get('department'),
                'position': data.get('position'),
                'salary': data.get('salary'),
                'salaryPaymentDay': data.get('salaryPaymentDay', 1),
                'startDate': data.get('startDate'),
                'status': data.get('status', EmployeeStatus.ACTIVE),
                'workType': data.get('workType', 'Tam Zamanlı'),
                'isShiftWorker': 1 if data.get('isShiftWorker') else 0,
                'avatar': data.get('avatar'),
                'address': data.get('address'),
                'city': data.get('city'),
                'country': data.get('country', 'Türkiye'),
            }
            
            employee_id = self.db.insert('employees', employee_data)
            logger.info(f"✅ Employee created: {employee_id}")
            return self.get_by_id(employee_id)
        except Exception as e:
            logger.error(f"❌ Create employee failed: {e}")
            raise
    
    def update(self, employee_id: int, data: Dict[str, Any]) -> Dict:
        """Çalışan güncelle"""
        try:
            # Email update ediliyorsa duplicate kontrol et
            if 'email' in data:
                existing = self.db.execute_one(
                    'SELECT id FROM employees WHERE email = ? AND id != ?', 
                    (data['email'], employee_id)
                )
                if existing:
                    raise ValueError(f"Email '{data['email']}' başka bir çalışan tarafından kullanılıyor")
            
            # Sadece update edilebilir alanları al
            update_data = {}
            allowed_fields = [
                'firstName', 'lastName', 'email', 'phone', 'department', 'position',
                'salary', 'salaryPaymentDay', 'endDate', 'status', 'workType', 'isShiftWorker', 'avatar',
                'address', 'city', 'country'
            ]
            
            for field in allowed_fields:
                if field in data:
                    if field == 'isShiftWorker':
                        update_data[field] = 1 if data[field] else 0
                    else:
                        update_data[field] = data[field]
            
            update_data['updatedAt'] = datetime.now().isoformat()
            
            self.db.update('employees', update_data, {'id': employee_id})
            logger.info(f"✅ Employee updated: {employee_id}")
            return self.get_by_id(employee_id)
        except Exception as e:
            logger.error(f"❌ Update employee failed: {e}")
            raise
    
    def delete(self, employee_id: int) -> bool:
        """Çalışan sil"""
        try:
            self.db.delete('employees', {'id': employee_id})
            logger.info(f"✅ Employee deleted: {employee_id}")
            return True
        except Exception as e:
            logger.error(f"❌ Delete employee failed: {e}")
            raise
    
    def get_stats(self) -> Dict[str, int]:
        """İstatistikler getir"""
        try:
            total = self.db.execute_one('SELECT COUNT(*) as count FROM employees')
            active = self.db.execute_one(
                'SELECT COUNT(*) as count FROM employees WHERE status = ?',
                (EmployeeStatus.ACTIVE,)
            )
            on_leave = self.db.execute_one(
                'SELECT COUNT(*) as count FROM employees WHERE status = ?',
                (EmployeeStatus.ON_LEAVE,)
            )
            terminated = self.db.execute_one(
                'SELECT COUNT(*) as count FROM employees WHERE status = ?',
                (EmployeeStatus.TERMINATED,)
            )
            
            return {
                'total': total['count'] if total else 0,
                'active': active['count'] if active else 0,
                'onLeave': on_leave['count'] if on_leave else 0,
                'terminated': terminated['count'] if terminated else 0,
            }
        except Exception as e:
            logger.error(f"❌ Get stats failed: {e}")
            raise


def get_employee_service() -> EmployeeService:
    """Employee service singleton'ı getir"""
    if not hasattr(get_employee_service, '_instance'):
        get_employee_service._instance = EmployeeService()
    return get_employee_service._instance
