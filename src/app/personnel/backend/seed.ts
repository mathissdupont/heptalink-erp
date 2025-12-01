import { initializePersonnelDB } from './database';
import { employeeDB } from './employees';
import { shiftDB } from './shifts';
import { leaveDB } from './leaves';
import { EmployeeStatus, ShiftType, LeaveType, LeaveStatus } from './database';

async function seedPersonnelData() {
  console.log('🌱 Personnel database seed başlatılıyor...');

  try {
    // Database'i initialize et
    initializePersonnelDB();

    console.log('✅ Database tables oluşturuldu');

    // Örnek çalışanlar ekle
    const employee1 = employeeDB.create({
      firstName: 'Ahmet',
      lastName: 'Yılmaz',
      email: 'ahmet.yilmaz@heptalink.com',
      phone: '5551234567',
      department: 'IT',
      position: 'Senior Developer',
      salary: 75000,
      startDate: '2023-01-15',
      status: EmployeeStatus.ACTIVE,
      city: 'İstanbul',
      country: 'Türkiye',
    });

    const employee2 = employeeDB.create({
      firstName: 'Ayşe',
      lastName: 'Demir',
      email: 'ayse.demir@heptalink.com',
      phone: '5559876543',
      department: 'HR',
      position: 'HR Manager',
      salary: 65000,
      startDate: '2022-06-01',
      status: EmployeeStatus.ACTIVE,
      city: 'Ankara',
      country: 'Türkiye',
    });

    const employee3 = employeeDB.create({
      firstName: 'Mehmet',
      lastName: 'Kaya',
      email: 'mehmet.kaya@heptalink.com',
      phone: '5557778899',
      department: 'IT',
      position: 'DevOps Engineer',
      salary: 70000,
      startDate: '2023-03-10',
      status: EmployeeStatus.ACTIVE,
      city: 'İzmir',
      country: 'Türkiye',
    });

    const employee4 = employeeDB.create({
      firstName: 'Zeynep',
      lastName: 'Şahin',
      email: 'zeynep.sahin@heptalink.com',
      phone: '5553334455',
      department: 'Finance',
      position: 'Accountant',
      salary: 55000,
      startDate: '2024-01-05',
      status: EmployeeStatus.ON_LEAVE,
      city: 'Bursa',
      country: 'Türkiye',
    });

    const employee5 = employeeDB.create({
      firstName: 'Can',
      lastName: 'Öztürk',
      email: 'can.ozturk@heptalink.com',
      phone: '5556667788',
      department: 'IT',
      position: 'Junior Developer',
      salary: 45000,
      startDate: '2024-06-15',
      status: EmployeeStatus.ACTIVE,
      city: 'Antalya',
      country: 'Türkiye',
    });

    console.log('✅ 5 çalışan eklendi');

    // Örnek vardiyalar ekle
    shiftDB.create({
      employeeId: employee1.id,
      date: '2025-12-01',
      startTime: '2025-12-01T09:00:00',
      endTime: '2025-12-01T18:00:00',
      type: ShiftType.FULL_DAY,
      notes: 'Normal mesai',
    });

    shiftDB.create({
      employeeId: employee3.id,
      date: '2025-12-01',
      startTime: '2025-12-01T14:00:00',
      endTime: '2025-12-01T22:00:00',
      type: ShiftType.EVENING,
      notes: 'Akşam vardiyası',
    });

    shiftDB.create({
      employeeId: employee5.id,
      date: '2025-12-01',
      startTime: '2025-12-01T22:00:00',
      endTime: '2025-12-02T06:00:00',
      type: ShiftType.NIGHT,
      notes: 'Gece vardiyası',
    });

    console.log('✅ 3 vardiya eklendi');

    // Örnek izin talepleri ekle
    leaveDB.create({
      employeeId: employee4.id,
      startDate: '2025-12-10',
      endDate: '2025-12-15',
      type: LeaveType.ANNUAL,
      reason: 'Yıllık izin',
    });

    leaveDB.updateStatus(1, LeaveStatus.APPROVED, 'Ayşe Demir');

    leaveDB.create({
      employeeId: employee1.id,
      startDate: '2025-12-20',
      endDate: '2025-12-22',
      type: LeaveType.SICK,
      reason: 'Hastalık',
    });

    leaveDB.create({
      employeeId: employee3.id,
      startDate: '2025-12-25',
      endDate: '2025-12-30',
      type: LeaveType.ANNUAL,
      reason: 'Tatil',
    });

    console.log('✅ 3 izin talebi eklendi');

    const stats = employeeDB.getStats();

    console.log('\n🎉 Personnel database seed tamamlandı!');
    console.log(`
📊 Özet:
- ${stats.total} Çalışan
- ${stats.active} Aktif
- ${stats.onLeave} İzinli
- 3 Vardiya
- 3 İzin Talebi
    `);

  } catch (error) {
    console.error('❌ Seed hatası:', error);
    process.exit(1);
  }
}

// Script çalıştır
seedPersonnelData();
