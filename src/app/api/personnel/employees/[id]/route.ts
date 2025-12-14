import { NextResponse } from 'next/server';
import { employeeDB } from '@/app/personnel/backend/employees';

// GET: Tek çalışan detayı
export async function GET(
  req: Request,
  ctx: { params: any }
) {
  try {
    const p = ctx?.params;
    const resolved = p && typeof p.then === 'function' ? await p : p;
    const idParam: string = resolved?.id;
    const id = parseInt(idParam);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, message: 'Geçersiz ID.' },
        { status: 400 }
      );
    }

    const employee = employeeDB.getById(id);
    
    if (!employee) {
      return NextResponse.json(
        { success: false, message: 'Çalışan bulunamadı.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: employee,
    });
  } catch (error: any) {
    console.error('GET /api/personnel/employees/[id] error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Çalışan getirilemedi.' },
      { status: 500 }
    );
  }
}

// PUT: Çalışan güncelle
export async function PUT(
  req: Request,
  ctx: { params: any }
) {
  try {
    const p = ctx?.params;
    const resolved = p && typeof p.then === 'function' ? await p : p;
    const idParam: string = resolved?.id;
    const id = parseInt(idParam);
    const body = await req.json();
    
    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, message: 'Geçersiz ID.' },
        { status: 400 }
      );
    }

    // Whitelist and coerce fields
    const payload: any = {};
    if (body.firstName !== undefined) payload.firstName = String(body.firstName);
    if (body.lastName !== undefined) payload.lastName = String(body.lastName);
    if (body.email !== undefined) payload.email = String(body.email);
    if (body.phone !== undefined) payload.phone = body.phone ? String(body.phone) : null;
    if (body.department !== undefined) payload.department = String(body.department);
    if (body.position !== undefined) payload.position = String(body.position);
    if (body.salary !== undefined) payload.salary = Number(body.salary);
    if (body.startDate !== undefined) payload.startDate = String(body.startDate);
    if (body.endDate !== undefined) payload.endDate = body.endDate ? String(body.endDate) : null;
    if (body.status !== undefined) payload.status = String(body.status);
    if (body.workType !== undefined) payload.workType = String(body.workType);
    if (body.isShiftWorker !== undefined) payload.isShiftWorker = body.isShiftWorker ? 1 : 0;
    if (body.avatar !== undefined) payload.avatar = body.avatar ? String(body.avatar) : null;
    if (body.address !== undefined) payload.address = body.address ? String(body.address) : null;
    if (body.city !== undefined) payload.city = body.city ? String(body.city) : null;
    if (body.country !== undefined) payload.country = String(body.country);

    const updatedEmployee = employeeDB.update(id, payload);

    return NextResponse.json({
      success: true,
      data: updatedEmployee,
      message: 'Çalışan başarıyla güncellendi.',
    });
  } catch (error: any) {
    console.error('PUT /api/personnel/employees/[id] error:', error);
    if (error?.message && error.message.includes('UNIQUE constraint failed')) {
      return NextResponse.json(
        { success: false, message: 'Bu email adresi zaten kullanılıyor.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, message: 'Çalışan güncellenemedi.' },
      { status: 500 }
    );
  }
}

// DELETE: Çalışan sil
export async function DELETE(
  req: Request,
  ctx: { params: any }
) {
  try {
    const p = ctx?.params;
    const resolved = p && typeof p.then === 'function' ? await p : p;
    const idParam: string = resolved?.id;
    const id = parseInt(idParam);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, message: 'Geçersiz ID.' },
        { status: 400 }
      );
    }

    employeeDB.delete(id);

    return NextResponse.json({
      success: true,
      message: 'Çalışan başarıyla silindi.',
    });
  } catch (error: any) {
    console.error('DELETE /api/personnel/employees/[id] error:', error);
    
    return NextResponse.json(
      { success: false, message: error?.message || 'Çalışan silinemedi.' },
      { status: 500 }
    );
  }
}
