import { NextResponse } from 'next/server';
import { employeeDB } from '@/app/personnel/backend/employees';
import { EmployeeStatus } from '@/app/personnel/backend/database';

// GET: Tüm çalışanları listele
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') as EmployeeStatus | null;
    const department = searchParams.get('department');

    const filters: any = {};
    if (status) filters.status = status;
    if (department) filters.department = department;

    const employees = employeeDB.getAll(filters);
    
    return NextResponse.json({
      success: true,
      data: employees,
      count: employees.length,
    });
  } catch (error) {
    console.error('GET /api/personnel/employees error:', error);
    return NextResponse.json(
      { success: false, message: 'Çalışanlar getirilemedi.' },
      { status: 500 }
    );
  }
}

// POST: Yeni çalışan ekle
export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // Validasyon
    if (!body.firstName || !body.lastName || !body.email) {
      return NextResponse.json(
        { success: false, message: 'Ad, Soyad ve Email zorunludur.' },
        { status: 400 }
      );
    }

    const newEmployee = employeeDB.create({
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      phone: body.phone,
      department: body.department,
      position: body.position,
      salary: parseFloat(body.salary),
      startDate: body.startDate,
      status: body.status || EmployeeStatus.ACTIVE,
      workType: body.workType || body.type || 'Tam Zamanlı',
      isShiftWorker: body.isShiftWorker ?? (body.type === 'Vardiyalı' ? 1 : 0),
      avatar: body.avatar,
      address: body.address,
      city: body.city,
      country: body.country || 'Türkiye',
    });

    return NextResponse.json({
      success: true,
      data: newEmployee,
      message: 'Çalışan başarıyla eklendi.',
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/personnel/employees error:', error);
    
    // Email duplicate hatası kontrolü
    if (error.message?.includes('UNIQUE constraint failed')) {
      return NextResponse.json(
        { success: false, message: 'Bu email adresi zaten kullanılıyor.' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: 'Çalışan eklenemedi.' },
      { status: 500 }
    );
  }
}
