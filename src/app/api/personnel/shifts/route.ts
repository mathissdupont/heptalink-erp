import { NextResponse } from 'next/server';
import { shiftDB } from '@/app/personnel/backend/shifts';
import { ShiftType } from '@/app/personnel/backend/database';

// GET: Tüm vardiyaları listele
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get('employeeId');
    const date = searchParams.get('date');

    const filters: any = {};
    if (employeeId) {
      const empId = parseInt(employeeId);
      if (!isNaN(empId)) {
        filters.employeeId = empId;
      }
    }
    if (date) filters.date = date;

    const shifts = shiftDB.getAll(filters);
    
    return NextResponse.json({
      success: true,
      data: shifts,
      count: shifts.length,
    });
  } catch (error: any) {
    console.error('GET /api/personnel/shifts error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Vardiyalar getirilemedi.' },
      { status: 500 }
    );
  }
}

// POST: Yeni vardiya oluştur
export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    if (!body.employeeId || !body.date || !body.startTime || !body.endTime || !body.type) {
      return NextResponse.json(
        { success: false, message: 'Tüm zorunlu alanları doldurun.' },
        { status: 400 }
      );
    }

    const employeeId = parseInt(body.employeeId);
    if (isNaN(employeeId)) {
      return NextResponse.json(
        { success: false, message: 'Geçersiz Çalışan ID.' },
        { status: 400 }
      );
    }

    let newShift;
    try {
      newShift = shiftDB.create({
        employeeId: employeeId,
        date: body.date,
        startTime: body.startTime,
        endTime: body.endTime,
        type: body.type as ShiftType,
        notes: body.notes,
      });
    } catch (e: any) {
      if (e.message === 'SHIFT_OVERLAP') {
        return NextResponse.json(
          { success: false, message: 'Bu çalışanın aynı saatlerde mevcut vardiyası var.' },
          { status: 409 }
        );
      }
      throw e;
    }

    return NextResponse.json({
      success: true,
      data: newShift,
      message: 'Vardiya başarıyla oluşturuldu.',
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/personnel/shifts error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Vardiya oluşturulamadı.' },
      { status: 500 }
    );
  }
}

// DELETE: Vardiya sil
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Vardiya ID gerekli.' },
        { status: 400 }
      );
    }

    const shiftId = parseInt(id);
    if (isNaN(shiftId)) {
      return NextResponse.json(
        { success: false, message: 'Geçersiz Vardiya ID.' },
        { status: 400 }
      );
    }

    shiftDB.delete(shiftId);

    return NextResponse.json({
      success: true,
      message: 'Vardiya başarıyla silindi.',
    });
  } catch (error: any) {
    console.error('DELETE /api/personnel/shifts error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Vardiya silinemedi.' },
      { status: 500 }
    );
  }
}
