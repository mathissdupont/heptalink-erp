import { NextResponse } from 'next/server';
import { leaveDB } from '@/app/personnel/backend/leaves';
import { LeaveType, LeaveStatus } from '@/app/personnel/backend/database';

// GET: Tüm izinleri listele
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get('employeeId');
    const status = searchParams.get('status') as LeaveStatus | null;

    const filters: any = {};
    if (employeeId) filters.employeeId = parseInt(employeeId);
    if (status) filters.status = status;

    const leaves = leaveDB.getAll(filters);
    
    return NextResponse.json({
      success: true,
      data: leaves,
      count: leaves.length,
    });
  } catch (error) {
    console.error('GET /api/personnel/leaves error:', error);
    return NextResponse.json(
      { success: false, message: 'İzinler getirilemedi.' },
      { status: 500 }
    );
  }
}

// POST: Yeni izin talebi oluştur
export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    if (!body.employeeId || !body.startDate || !body.endDate || !body.type) {
      return NextResponse.json(
        { success: false, message: 'Tüm zorunlu alanları doldurun.' },
        { status: 400 }
      );
    }

    const newLeave = leaveDB.create({
      employeeId: parseInt(body.employeeId),
      startDate: body.startDate,
      endDate: body.endDate,
      type: body.type as LeaveType,
      reason: body.reason,
    });

    return NextResponse.json({
      success: true,
      data: newLeave,
      message: 'İzin talebi başarıyla oluşturuldu.',
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/personnel/leaves error:', error);
    return NextResponse.json(
      { success: false, message: 'İzin talebi oluşturulamadı.' },
      { status: 500 }
    );
  }
}

// PUT: İzin durumunu güncelle
export async function PUT(req: Request) {
  try {
    const body = await req.json();
    
    if (!body.id || !body.status) {
      return NextResponse.json(
        { success: false, message: 'İzin ID ve durum gerekli.' },
        { status: 400 }
      );
    }

    const updatedLeave = leaveDB.updateStatus(
      parseInt(body.id),
      body.status as LeaveStatus,
      body.approvedBy
    );

    return NextResponse.json({
      success: true,
      data: updatedLeave,
      message: 'İzin durumu güncellendi.',
    });
  } catch (error) {
    console.error('PUT /api/personnel/leaves error:', error);
    return NextResponse.json(
      { success: false, message: 'İzin güncellenemedi.' },
      { status: 500 }
    );
  }
}

// DELETE: İzin sil
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'İzin ID gerekli.' },
        { status: 400 }
      );
    }

    leaveDB.delete(parseInt(id));

    return NextResponse.json({
      success: true,
      message: 'İzin başarıyla silindi.',
    });
  } catch (error) {
    console.error('DELETE /api/personnel/leaves error:', error);
    return NextResponse.json(
      { success: false, message: 'İzin silinemedi.' },
      { status: 500 }
    );
  }
}
