import { getPersonnelDB } from './connection';
import { ShiftPreset } from './database';

export const shiftPresetDB = {
  // Tüm presetleri getir
  getAll(activeOnly: boolean = false): ShiftPreset[] {
    const db = getPersonnelDB();
    let query = 'SELECT * FROM shift_presets';
    
    if (activeOnly) {
      query += ' WHERE isActive = 1';
    }
    
    query += ' ORDER BY name ASC';
    
    return db.prepare(query).all() as ShiftPreset[];
  },

  // ID ile preset getir
  getById(id: number): ShiftPreset | undefined {
    const db = getPersonnelDB();
    return db.prepare('SELECT * FROM shift_presets WHERE id = ?').get(id) as ShiftPreset | undefined;
  },

  // Yeni preset oluştur
  create(data: Omit<ShiftPreset, 'id' | 'createdAt' | 'updatedAt'>): ShiftPreset {
    const db = getPersonnelDB();
    const stmt = db.prepare(`
      INSERT INTO shift_presets (name, startTime, endTime, color, isActive)
      VALUES (?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.name,
      data.startTime,
      data.endTime,
      data.color || '#3B82F6',
      data.isActive ? 1 : 0
    );

    return db.prepare('SELECT * FROM shift_presets WHERE id = ?').get(result.lastInsertRowid) as ShiftPreset;
  },

  // Preset güncelle
  update(id: number, data: Partial<Omit<ShiftPreset, 'id' | 'createdAt' | 'updatedAt'>>): ShiftPreset {
    const db = getPersonnelDB();
    const updates: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.startTime !== undefined) {
      updates.push('startTime = ?');
      values.push(data.startTime);
    }
    if (data.endTime !== undefined) {
      updates.push('endTime = ?');
      values.push(data.endTime);
    }
    if (data.color !== undefined) {
      updates.push('color = ?');
      values.push(data.color);
    }
    if (data.isActive !== undefined) {
      updates.push('isActive = ?');
      values.push(data.isActive ? 1 : 0);
    }

    updates.push("updatedAt = datetime('now')");
    values.push(id);

    const stmt = db.prepare(`
      UPDATE shift_presets
      SET ${updates.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return db.prepare('SELECT * FROM shift_presets WHERE id = ?').get(id) as ShiftPreset;
  },

  // Preset sil
  delete(id: number): void {
    const db = getPersonnelDB();
    db.prepare('DELETE FROM shift_presets WHERE id = ?').run(id);
  },

  // Preset aktif/pasif yap
  toggleActive(id: number): ShiftPreset {
    const db = getPersonnelDB();
    const current = this.getById(id);
    if (!current) throw new Error('Preset not found');
    
    return this.update(id, { isActive: !current.isActive });
  }
};
