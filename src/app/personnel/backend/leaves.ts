import { getPersonnelDB } from './connection';
import { Leave, LeaveType, LeaveStatus } from './database';

export const leaveDB = {
  // Tüm izinleri getir (employee bilgisi ile)
  getAll(filters?: { employeeId?: number; status?: LeaveStatus }): any[] {
    const db = getPersonnelDB();
    let query = `
      SELECT 
        l.*,
        e.firstName,
        e.lastName,
        e.department,
        e.position
      FROM leaves l
      LEFT JOIN employees e ON l.employeeId = e.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filters?.employeeId) {
      query += ' AND l.employeeId = ?';
      params.push(filters.employeeId);
    }

    if (filters?.status) {
      query += ' AND l.status = ?';
      params.push(filters.status);
    }

    query += ' ORDER BY l.createdAt DESC';

    const results = db.prepare(query).all(...params) as any[];
    
    // Transform to include employee object
    return results.map(row => ({
      id: row.id,
      employeeId: row.employeeId,
      startDate: row.startDate,
      endDate: row.endDate,
      type: row.type,
      status: row.status,
      reason: row.reason,
      approvedBy: row.approvedBy,
      approvedAt: row.approvedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      employee: {
        firstName: row.firstName,
        lastName: row.lastName,
        department: row.department,
        position: row.position
      }
    }));
  },

  // İzin talebi oluştur
  create(data: Omit<Leave, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'approvedBy' | 'approvedAt'>): Leave {
    const db = getPersonnelDB();
    const stmt = db.prepare(`
      INSERT INTO leaves (employeeId, startDate, endDate, type, reason)
      VALUES (?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.employeeId,
      data.startDate,
      data.endDate,
      data.type,
      data.reason || null
    );

    return db.prepare('SELECT * FROM leaves WHERE id = ?').get(result.lastInsertRowid) as Leave;
  },

  // İzin durumunu güncelle
  updateStatus(id: number, status: LeaveStatus, approvedBy?: string): Leave {
    const db = getPersonnelDB();
    const stmt = db.prepare(`
      UPDATE leaves
      SET status = ?,
          approvedBy = ?,
          approvedAt = CASE WHEN ? = 'APPROVED' THEN datetime('now') ELSE NULL END,
          updatedAt = datetime('now')
      WHERE id = ?
    `);

    stmt.run(status, approvedBy || null, status, id);
    // Çalışan durumunu senkronize et
    const row = db.prepare('SELECT employeeId FROM leaves WHERE id = ?').get(id) as { employeeId: number } | undefined;
    if (row?.employeeId) {
      if (status === LeaveStatus.APPROVED) {
        db.prepare('UPDATE employees SET status = "ON_LEAVE", updatedAt = datetime("now") WHERE id = ?').run(row.employeeId);
      } else if (status === LeaveStatus.REJECTED || status === LeaveStatus.CANCELLED) {
        db.prepare('UPDATE employees SET status = "ACTIVE", updatedAt = datetime("now") WHERE id = ?').run(row.employeeId);
      }
    }
    return db.prepare('SELECT * FROM leaves WHERE id = ?').get(id) as Leave;
  },

  // İzin sil
  delete(id: number): void {
    const db = getPersonnelDB();
    db.prepare('DELETE FROM leaves WHERE id = ?').run(id);
  },

  // Bekleyen izinler
  getPending(): Leave[] {
    const db = getPersonnelDB();
    return db.prepare('SELECT * FROM leaves WHERE status = ? ORDER BY createdAt ASC')
      .all(LeaveStatus.PENDING) as Leave[];
  },
};
