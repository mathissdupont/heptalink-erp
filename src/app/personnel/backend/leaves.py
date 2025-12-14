"""
Personnel Modülü - İzin İşlemleri
Personnel Module - Leave Operations
"""

from typing import List, Optional, Dict, Any
from datetime import datetime
import logging
from .database import get_personnel_db, LeaveStatus, EmployeeStatus

logger = logging.getLogger(__name__)


class LeaveService:
    """İzin yönetim servisi"""
    
    def __init__(self):
        self.db = get_personnel_db()
    
    def get_all(self, employee_id: Optional[int] = None, status: Optional[str] = None) -> List[Dict]:
        """Tüm izinleri getir (çalışan bilgisi ile)"""
        try:
            query = '''
                SELECT 
                    l.*,
                    e.firstName,
                    e.lastName,
                    e.department,
                    e.position
                FROM leaves l
                LEFT JOIN employees e ON l.employeeId = e.id
                WHERE 1=1
            '''
            params = []
            
            if employee_id:
                query += ' AND l.employeeId = ?'
                params.append(employee_id)
            
            if status:
                query += ' AND l.status = ?'
                params.append(status)
            
            query += ' ORDER BY l.createdAt DESC'
            
            results = self.db.execute(query, tuple(params))
            
            # Çalışan nesnesini ekle
            for result in results:
                result['employee'] = {
                    'firstName': result.get('firstName'),
                    'lastName': result.get('lastName'),
                    'department': result.get('department'),
                    'position': result.get('position'),
                }
            
            return results
        except Exception as e:
            logger.error(f"❌ Get leaves failed: {e}")
            raise
    
    def get_by_id(self, leave_id: int) -> Optional[Dict]:
        """ID ile izin getir"""
        try:
            return self.db.execute_one('SELECT * FROM leaves WHERE id = ?', (leave_id,))
        except Exception as e:
            logger.error(f"❌ Get leave failed: {e}")
            raise
    
    def create(self, data: Dict[str, Any]) -> Dict:
        """İzin talebi oluştur"""
        try:
            leave_data = {
                'employeeId': data.get('employeeId'),
                'startDate': data.get('startDate'),
                'endDate': data.get('endDate'),
                'type': data.get('type'),
                'reason': data.get('reason'),
                'status': LeaveStatus.PENDING,
            }
            
            leave_id = self.db.insert('leaves', leave_data)
            logger.info(f"✅ Leave request created: {leave_id}")
            return self.get_by_id(leave_id)
        except Exception as e:
            logger.error(f"❌ Create leave failed: {e}")
            raise
    
    def update_status(self, leave_id: int, status: str, approved_by: Optional[str] = None) -> Dict:
        """İzin durumunu güncelle ve çalışan durumunu senkronize et"""
        try:
            if status not in [LeaveStatus.PENDING, LeaveStatus.APPROVED, LeaveStatus.REJECTED, LeaveStatus.CANCELLED]:
                raise ValueError(f"Invalid status: {status}")
            
            # İzin durumunu güncelle
            update_data = {
                'status': status,
                'approvedBy': approved_by,
                'updatedAt': datetime.now().isoformat(),
            }
            
            if status == LeaveStatus.APPROVED:
                update_data['approvedAt'] = datetime.now().isoformat()
            
            self.db.update('leaves', update_data, {'id': leave_id})
            
            # Çalışan durumunu senkronize et
            leave = self.get_by_id(leave_id)
            if leave:
                employee_id = leave['employeeId']
                
                if status == LeaveStatus.APPROVED:
                    # İzin onaylandı → durumu ON_LEAVE yap
                    self.db.update(
                        'employees',
                        {
                            'status': EmployeeStatus.ON_LEAVE,
                            'updatedAt': datetime.now().isoformat()
                        },
                        {'id': employee_id}
                    )
                elif status in [LeaveStatus.REJECTED, LeaveStatus.CANCELLED]:
                    # İzin reddedildi/iptal edildi → durumu ACTIVE yap
                    self.db.update(
                        'employees',
                        {
                            'status': EmployeeStatus.ACTIVE,
                            'updatedAt': datetime.now().isoformat()
                        },
                        {'id': employee_id}
                    )
            
            logger.info(f"✅ Leave status updated: {leave_id} → {status}")
            return self.get_by_id(leave_id)
        except Exception as e:
            logger.error(f"❌ Update leave status failed: {e}")
            raise
    
    def delete(self, leave_id: int) -> bool:
        """İzin sil"""
        try:
            self.db.delete('leaves', {'id': leave_id})
            logger.info(f"✅ Leave deleted: {leave_id}")
            return True
        except Exception as e:
            logger.error(f"❌ Delete leave failed: {e}")
            raise
    
    def get_pending(self) -> List[Dict]:
        """Bekleyen izinleri getir"""
        try:
            return self.db.execute(
                'SELECT * FROM leaves WHERE status = ? ORDER BY createdAt ASC',
                (LeaveStatus.PENDING,)
            )
        except Exception as e:
            logger.error(f"❌ Get pending leaves failed: {e}")
            raise


def get_leave_service() -> LeaveService:
    """Leave service singleton'ı getir"""
    if not hasattr(get_leave_service, '_instance'):
        get_leave_service._instance = LeaveService()
    return get_leave_service._instance
