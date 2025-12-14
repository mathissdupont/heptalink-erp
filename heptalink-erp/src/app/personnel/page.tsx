"use client";
import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Plus, Search, MoreHorizontal, X, User, Calendar, Clock, Briefcase, Phone, Mail, Filter, Edit, Trash2, CheckCircle } from 'lucide-react';

type Employee = {
  id: number;
  name: string;
  dept: string;
  role: string;
  phone: string;
  email: string;
  salary: string;
  status: 'Aktif' | 'İzinli' | 'Pasif';
  type: string;
  hireDate: string;
};

type Leave = {
  id: number;
  employeeName: string;
  type: 'Yıllık' | 'Mazeret' | 'Hastalık';
  startDate: string;
  endDate: string;
  days: number;
  status: 'Beklemede' | 'Onaylandı' | 'Reddedildi';
  reason: string;
};

type Shift = {
  day: string;
  morning: string[];
  evening: string[];
  night: string[];
};

type ShiftPeriod = 'morning' | 'evening' | 'night';

export default function PersonnelPage() {
  const [activeTab, setActiveTab] = useState<'list' | 'shifts' | 'leaves'>('list');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('Pazartesi');
  const [selectedPeriod, setSelectedPeriod] = useState<ShiftPeriod>('morning');

  // --- MOCK DATA ---
  const [employees, setEmployees] = useState<Employee[]>([
    { id: 1, name: 'Ahmet Yılmaz', dept: 'Üretim', role: 'Teknisyen', phone: '0555 123 45 67', email: 'ahmet@heptapus.com', salary: '25000', status: 'Aktif', type: 'Tam Zamanlı', hireDate: '2023-01-10' },
    { id: 2, name: 'Ayşe Demir', dept: 'Satış', role: 'Uzman', phone: '0532 987 65 43', email: 'ayse@heptapus.com', salary: '30000', status: 'İzinli', type: 'Tam Zamanlı', hireDate: '2023-05-15' },
    { id: 3, name: 'Mehmet Kaya', dept: 'Lojistik', role: 'Şoför', phone: '0505 555 44 33', email: 'mehmet@heptapus.com', salary: '22000', status: 'Aktif', type: 'Vardiyalı', hireDate: '2024-02-01' },
    { id: 4, name: 'Ali Vural', dept: 'Üretim', role: 'Operatör', phone: '0544 888 77 66', email: 'ali@heptapus.com', salary: '20000', status: 'Aktif', type: 'Vardiyalı', hireDate: '2024-06-12' },
  ]);

  const [shifts, setShifts] = useState<Shift[]>([
    { day: 'Pazartesi', morning: ['Ahmet Y.', 'Mehmet K.'], evening: ['Ali V.'], night: ['Veli K.'] },
    { day: 'Salı', morning: ['Ahmet Y.', 'Ayşe D.'], evening: ['Mehmet K.'], night: ['Ali V.'] },
    { day: 'Çarşamba', morning: ['Ayşe D.', 'Veli K.'], evening: ['Ahmet Y.'], night: ['Mehmet K.'] },
    { day: 'Perşembe', morning: ['Ahmet Y.', 'Mehmet K.'], evening: ['Ali V.'], night: ['Veli K.'] },
    { day: 'Cuma', morning: ['Ahmet Y.', 'Ayşe D.'], evening: ['Mehmet K.'], night: ['Ali V.'] },
  ]);

  const [leaves, setLeaves] = useState<Leave[]>([
    { id: 1, employeeName: 'Ayşe Demir', type: 'Yıllık', startDate: '2025-11-25', endDate: '2025-11-29', days: 5, status: 'Onaylandı', reason: 'Aile ziyareti' },
    { id: 2, employeeName: 'Mehmet Kaya', type: 'Hastalık', startDate: '2025-11-20', endDate: '2025-11-22', days: 3, status: 'Beklemede', reason: 'Grip' },
  ]);

  // --- FORM STATE ---
  const [formData, setFormData] = useState({
    name: '', dept: '', role: '', phone: '', email: '', salary: '', type: 'Tam Zamanlı', hireDate: ''
  });

  const [leaveForm, setLeaveForm] = useState({
    employeeName: '', type: 'Yıllık', startDate: '', endDate: '', reason: ''
  });

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    const newEmp: Employee = { id: Date.now(), ...formData, status: 'Aktif' };
    setEmployees([...employees, newEmp]);
    setIsModalOpen(false);
    setFormData({ name: '', dept: '', role: '', phone: '', email: '', salary: '', type: 'Tam Zamanlı', hireDate: '' });
  };

  const handleDeleteEmployee = (id: number) => {
    if (confirm('Bu personeli silmek istediğinize emin misiniz?')) {
      setEmployees(employees.filter(emp => emp.id !== id));
    }
  };

  const handleEditEmployee = (emp: Employee) => {
    setSelectedEmployee(emp);
    setFormData({
      name: emp.name,
      dept: emp.dept,
      role: emp.role,
      phone: emp.phone,
      email: emp.email,
      salary: emp.salary,
      type: emp.type,
      hireDate: emp.hireDate
    });
    setIsModalOpen(true);
  };

  const handleAddLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const start = new Date(leaveForm.startDate);
    const end = new Date(leaveForm.endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    const newLeave: Leave = {
      id: Date.now(),
      ...leaveForm,
      type: leaveForm.type as 'Yıllık' | 'Mazeret' | 'Hastalık',
      days,
      status: 'Beklemede'
    };
    setLeaves([newLeave, ...leaves]);
    setIsLeaveModalOpen(false);
    setLeaveForm({ employeeName: '', type: 'Yıllık', startDate: '', endDate: '', reason: '' });
  };

  const handleLeaveAction = (id: number, action: 'Onaylandı' | 'Reddedildi') => {
    setLeaves(leaves.map(leave => 
      leave.id === id ? { ...leave, status: action } : leave
    ));
  };

  // Vardiya personel ekleme
  const handleAddToShift = (employeeName: string) => {
    setShifts(shifts.map(shift => {
      if (shift.day === selectedDay) {
        // Aynı kişi aynı günde başka vardiyada var mı kontrol et
        const isInOtherShift = shift.morning.includes(employeeName) || 
                               shift.evening.includes(employeeName) || 
                               shift.night.includes(employeeName);
        
        if (isInOtherShift && !shift[selectedPeriod].includes(employeeName)) {
          alert(`${employeeName} zaten ${shift.day} günü başka bir vardiyada!`);
          return shift;
        }
        
        // Aynı vardiyada zaten var mı?
        if (shift[selectedPeriod].includes(employeeName)) {
          return shift;
        }
        
        return {
          ...shift,
          [selectedPeriod]: [...shift[selectedPeriod], employeeName]
        };
      }
      return shift;
    }));
  };

  // Vardiya personel çıkarma
  const handleRemoveFromShift = (day: string, period: ShiftPeriod, employeeName: string) => {
    setShifts(shifts.map(shift => {
      if (shift.day === day) {
        return {
          ...shift,
          [period]: shift[period].filter(name => name !== employeeName)
        };
      }
      return shift;
    }));
  };

  // Mevcut vardiyada olan personeli getir
  const getCurrentShiftEmployees = () => {
    const currentShift = shifts.find(s => s.day === selectedDay);
    return currentShift ? currentShift[selectedPeriod] : [];
  };

  // Vardiyaya eklenebilecek personelleri getir (Vardiyalı çalışanlar)
  const getAvailableEmployees = () => {
    return employees.filter(emp => emp.type === 'Vardiyalı');
  };

  return (
    <DashboardLayout title="Personel Yönetimi">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Toplam Personel</p>
            <h3 className="text-3xl font-bold text-gray-900 mt-1">{employees.length}</h3>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><User size={24} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Aktif Vardiya</p>
            <h3 className="text-3xl font-bold text-green-600 mt-1">12</h3>
          </div>
          <div className="p-3 bg-green-50 text-green-600 rounded-xl"><Clock size={24} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">İzinli</p>
            <h3 className="text-3xl font-bold text-orange-500 mt-1">
              {employees.filter(e => e.status === 'İzinli').length}
            </h3>
          </div>
          <div className="p-3 bg-orange-50 text-orange-600 rounded-xl"><Calendar size={24} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Aylık Maaş Yükü</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">
              ₺{employees.reduce((acc, curr) => acc + Number(curr.salary), 0).toLocaleString()}
            </h3>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl"><Briefcase size={24} /></div>
        </div>
      </div>

      {/* Tabs & Actions */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div className="flex bg-gray-100 p-1 rounded-xl">
          <button onClick={() => setActiveTab('list')} className={`px-6 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Personel Listesi</button>
          <button onClick={() => setActiveTab('shifts')} className={`px-6 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'shifts' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Vardiya Planı</button>
          <button onClick={() => setActiveTab('leaves')} className={`px-6 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'leaves' ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>İzinler</button>
        </div>

        <div className="flex gap-3">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input type="text" placeholder="Ara..." className="pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <button className="p-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50"><Filter size={20} /></button>
            <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition flex items-center gap-2">
                <Plus size={20} /> Personel Ekle
            </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        
        {/* TAB: PERSONEL LISTESI */}
        {activeTab === 'list' && (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Personel Detayı</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">İletişim</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Pozisyon</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">İşe Giriş</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Durum</th>
                <th className="px-6 py-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold mr-3 shadow-md">
                            {emp.name.charAt(0)}
                        </div>
                        <div>
                            <div className="text-sm font-bold text-gray-900">{emp.name}</div>
                            <div className="text-xs text-gray-500">{emp.type}</div>
                        </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1 text-xs text-gray-600"><Phone size={12}/> {emp.phone}</div>
                        <div className="flex items-center gap-1 text-xs text-gray-500"><Mail size={12}/> {emp.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 font-medium">{emp.dept}</div>
                    <div className="text-xs text-gray-500">{emp.role}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 font-mono">{emp.hireDate}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full ${emp.status === 'Aktif' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {emp.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleEditEmployee(emp)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="Düzenle"
                      >
                        <Edit size={16}/>
                      </button>
                      <button 
                        onClick={() => handleDeleteEmployee(emp.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Sil"
                      >
                        <Trash2 size={16}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* TAB: VARDIYA PLANI */}
        {activeTab === 'shifts' && (
            <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Haftalık Vardiya Çizelgesi</h3>
                        <p className="text-sm text-gray-500 mt-1">Personel vardiya atamaları ve değişiklikleri</p>
                    </div>
                    <button 
                        onClick={() => setIsShiftModalOpen(true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 transition flex items-center gap-2"
                    >
                        <Plus size={18} /> Vardiya Düzenle
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse">
                        <thead>
                            <tr>
                                <th className="border p-3 bg-gray-50 text-left text-sm font-bold text-gray-600">Gün</th>
                                <th className="border p-3 bg-yellow-50 text-left text-sm font-bold text-yellow-800">Sabah (08:00 - 16:00)</th>
                                <th className="border p-3 bg-orange-50 text-left text-sm font-bold text-orange-800">Akşam (16:00 - 00:00)</th>
                                <th className="border p-3 bg-blue-50 text-left text-sm font-bold text-blue-800">Gece (00:00 - 08:00)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shifts.map((shift, idx) => (
                                <tr key={idx}>
                                    <td className="border p-4 font-bold text-gray-700">{shift.day}</td>
                                    <td className="border p-4">
                                        <div className="flex gap-2 flex-wrap">
                                            {shift.morning.map((p, i) => (
                                                <span key={i} className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-bold flex items-center gap-1 group">
                                                    {p}
                                                    <button 
                                                        onClick={() => handleRemoveFromShift(shift.day, 'morning', p)}
                                                        className="opacity-0 group-hover:opacity-100 hover:text-red-600 transition"
                                                        title="Çıkar"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </span>
                                            ))}
                                            {shift.morning.length === 0 && <span className="text-xs text-gray-400 italic">Atama yok</span>}
                                        </div>
                                    </td>
                                    <td className="border p-4">
                                         <div className="flex gap-2 flex-wrap">
                                            {shift.evening.map((p, i) => (
                                                <span key={i} className="px-2 py-1 bg-orange-100 text-orange-800 rounded text-xs font-bold flex items-center gap-1 group">
                                                    {p}
                                                    <button 
                                                        onClick={() => handleRemoveFromShift(shift.day, 'evening', p)}
                                                        className="opacity-0 group-hover:opacity-100 hover:text-red-600 transition"
                                                        title="Çıkar"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </span>
                                            ))}
                                            {shift.evening.length === 0 && <span className="text-xs text-gray-400 italic">Atama yok</span>}
                                        </div>
                                    </td>
                                    <td className="border p-4">
                                         <div className="flex gap-2 flex-wrap">
                                            {shift.night.map((p, i) => (
                                                <span key={i} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-bold flex items-center gap-1 group">
                                                    {p}
                                                    <button 
                                                        onClick={() => handleRemoveFromShift(shift.day, 'night', p)}
                                                        className="opacity-0 group-hover:opacity-100 hover:text-red-600 transition"
                                                        title="Çıkar"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </span>
                                            ))}
                                            {shift.night.length === 0 && <span className="text-xs text-gray-400 italic">Atama yok</span>}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        )}
        
        {/* TAB: İZİNLER */}
        {activeTab === 'leaves' && (
            <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">İzin Talepleri</h3>
                        <p className="text-sm text-gray-500 mt-1">Personel izin takip ve onay sistemi</p>
                    </div>
                    <button 
                        onClick={() => setIsLeaveModalOpen(true)}
                        className="bg-orange-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-orange-700 transition flex items-center gap-2"
                    >
                        <Plus size={18} /> İzin Talebi Oluştur
                    </button>
                </div>
                <div className="grid gap-4">
                    {leaves.map((leave) => (
                        <div key={leave.id} className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition">
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white font-bold shadow-md">
                                            {leave.employeeName.charAt(0)}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-gray-900">{leave.employeeName}</h4>
                                            <span className={`text-xs px-2 py-1 rounded-full font-bold ${
                                                leave.type === 'Yıllık' ? 'bg-blue-100 text-blue-700' :
                                                leave.type === 'Hastalık' ? 'bg-red-100 text-red-700' :
                                                'bg-yellow-100 text-yellow-700'
                                            }`}>
                                                {leave.type} İzin
                                            </span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                                        <div>
                                            <span className="text-gray-500">Başlangıç:</span>
                                            <span className="font-bold text-gray-900 ml-2">{leave.startDate}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Bitiş:</span>
                                            <span className="font-bold text-gray-900 ml-2">{leave.endDate}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Süre:</span>
                                            <span className="font-bold text-gray-900 ml-2">{leave.days} gün</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Durum:</span>
                                            <span className={`font-bold ml-2 ${
                                                leave.status === 'Onaylandı' ? 'text-green-600' :
                                                leave.status === 'Reddedildi' ? 'text-red-600' :
                                                'text-orange-600'
                                            }`}>
                                                {leave.status}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                                        <span className="font-bold">Açıklama:</span> {leave.reason}
                                    </div>
                                </div>
                                {leave.status === 'Beklemede' && (
                                    <div className="flex gap-2 ml-4">
                                        <button
                                            onClick={() => handleLeaveAction(leave.id, 'Onaylandı')}
                                            className="p-2 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg transition"
                                            title="Onayla"
                                        >
                                            <CheckCircle size={20} />
                                        </button>
                                        <button
                                            onClick={() => handleLeaveAction(leave.id, 'Reddedildi')}
                                            className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition"
                                            title="Reddet"
                                        >
                                            <X size={20} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    {leaves.length === 0 && (
                        <div className="text-center py-12 text-gray-500">
                            <Calendar size={48} className="mx-auto mb-3 text-gray-300" />
                            <p className="font-bold">Henüz izin talebi bulunmuyor</p>
                            <p className="text-sm">Yeni izin talebi oluşturmak için yukarıdaki butonu kullanın</p>
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>

      {/* ADD EMPLOYEE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50">
                <div>
                  <h3 className="font-bold text-lg text-gray-800">Yeni Personel Kartı</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Tüm bilgileri eksiksiz doldurun</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg transition"><X className="text-gray-400 hover:text-red-500 transition"/></button>
            </div>
            <form onSubmit={handleAddEmployee} className="p-8 grid grid-cols-2 gap-6 max-h-[70vh] overflow-y-auto">
                <div className="col-span-2 md:col-span-1">
                    <label className="block text-sm font-bold text-gray-700 mb-1">Ad Soyad</label>
                    <input required className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" 
                        value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div className="col-span-2 md:col-span-1">
                    <label className="block text-sm font-bold text-gray-700 mb-1">TC Kimlik / Pasaport</label>
                    <input className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Departman</label>
                    <select className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                         value={formData.dept} onChange={e => setFormData({...formData, dept: e.target.value})}>
                        <option value="">Seçiniz</option>
                        <option value="Üretim">Üretim</option>
                        <option value="Satış">Satış</option>
                        <option value="IT">IT</option>
                        <option value="Lojistik">Lojistik</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Ünvan</label>
                    <input className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Telefon</label>
                    <input type="tel" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Email</label>
                    <input type="email" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Maaş (₺)</label>
                    <input type="number" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                        value={formData.salary} onChange={e => setFormData({...formData, salary: e.target.value})} />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">İşe Giriş Tarihi</label>
                    <input type="date" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.hireDate} onChange={e => setFormData({...formData, hireDate: e.target.value})} />
                </div>
                <div className="col-span-2 pt-4">
                    <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg">Kaydet ve Personeli Oluştur</button>
                </div>
            </form>
          </div>
        </div>
      )}

      {/* VARDIYA DÜZENLEME MODAL */}
      {isShiftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setIsShiftModalOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl animate-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50">
                <div>
                  <h3 className="font-bold text-lg text-gray-800">Vardiya Planı Oluştur</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Gün ve vardiya seçerek personel atayın</p>
                </div>
                <button onClick={() => setIsShiftModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg transition">
                  <X className="text-gray-400 hover:text-red-500 transition"/>
                </button>
            </div>
            <div className="p-6 max-h-[70vh] overflow-y-auto">
              {/* Gün ve Vardiya Seçimi */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gün Seçin</label>
                  <select 
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                  >
                    <option value="Pazartesi">Pazartesi</option>
                    <option value="Salı">Salı</option>
                    <option value="Çarşamba">Çarşamba</option>
                    <option value="Perşembe">Perşembe</option>
                    <option value="Cuma">Cuma</option>
                    <option value="Cumartesi">Cumartesi</option>
                    <option value="Pazar">Pazar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vardiya Seçin</label>
                  <select 
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                    value={selectedPeriod}
                    onChange={(e) => setSelectedPeriod(e.target.value as ShiftPeriod)}
                  >
                    <option value="morning">🌅 Sabah Vardiyası (08:00 - 16:00)</option>
                    <option value="evening">🌆 Akşam Vardiyası (16:00 - 00:00)</option>
                    <option value="night">🌙 Gece Vardiyası (00:00 - 08:00)</option>
                  </select>
                </div>
              </div>

              {/* Mevcut Vardiya Durumu */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-blue-900">
                    {selectedDay} - {selectedPeriod === 'morning' ? 'Sabah' : selectedPeriod === 'evening' ? 'Akşam' : 'Gece'} Vardiyası
                  </h4>
                  <span className="text-sm text-blue-700 font-bold">
                    {getCurrentShiftEmployees().length} Kişi
                  </span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {getCurrentShiftEmployees().length > 0 ? (
                    getCurrentShiftEmployees().map((name, idx) => (
                      <span key={idx} className="px-3 py-1 bg-blue-600 text-white rounded-full text-xs font-bold flex items-center gap-1.5">
                        {name}
                        <button 
                          onClick={() => handleRemoveFromShift(selectedDay, selectedPeriod, name)}
                          className="hover:text-red-300 transition"
                          title="Vardiyadan Çıkar"
                        >
                          <X size={14} />
                        </button>
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-blue-600 italic">Bu vardiyaya henüz personel atanmamış</span>
                  )}
                </div>
              </div>

              {/* Personel Listesi */}
              <div>
                <h4 className="font-bold text-gray-800 mb-3">Vardiyalı Personeller</h4>
                <div className="grid gap-3">
                  {getAvailableEmployees().map(emp => {
                    const isInCurrentShift = getCurrentShiftEmployees().includes(emp.name);
                    const currentDayShift = shifts.find(s => s.day === selectedDay);
                    const isInOtherShiftToday = currentDayShift && (
                      (selectedPeriod !== 'morning' && currentDayShift.morning.includes(emp.name)) ||
                      (selectedPeriod !== 'evening' && currentDayShift.evening.includes(emp.name)) ||
                      (selectedPeriod !== 'night' && currentDayShift.night.includes(emp.name))
                    );

                    return (
                      <div 
                        key={emp.id} 
                        className={`flex items-center justify-between p-3 border rounded-lg transition ${
                          isInCurrentShift 
                            ? 'border-blue-500 bg-blue-50' 
                            : isInOtherShiftToday
                            ? 'border-gray-300 bg-gray-100 opacity-50'
                            : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                            {emp.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 text-sm">{emp.name}</div>
                            <div className="text-xs text-gray-500">{emp.dept} - {emp.role}</div>
                          </div>
                        </div>
                        {isInOtherShiftToday ? (
                          <span className="text-xs text-gray-500 italic">Başka vardiyada</span>
                        ) : isInCurrentShift ? (
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">✓ Atandı</span>
                        ) : (
                          <button
                            onClick={() => handleAddToShift(emp.name)}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1"
                          >
                            <Plus size={14} /> Vardiyaya Ekle
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {getAvailableEmployees().length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <User size={36} className="mx-auto mb-2 text-gray-300" />
                      <p className="text-sm font-bold">Vardiyalı personel bulunamadı</p>
                      <p className="text-xs mt-1">Personel eklerken "Vardiyalı" tipini seçin</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3">
              <button onClick={() => setIsShiftModalOpen(false)} className="px-5 py-2.5 border border-gray-300 rounded-lg font-bold text-gray-700 hover:bg-gray-100 transition">
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* İZİN TALEBİ MODAL */}
      {isLeaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setIsLeaveModalOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-orange-50 to-red-50">
                <div>
                  <h3 className="font-bold text-lg text-gray-800">Yeni İzin Talebi</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Personel izin kaydı oluştur</p>
                </div>
                <button onClick={() => setIsLeaveModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg transition">
                  <X className="text-gray-400 hover:text-red-500 transition"/>
                </button>
            </div>
            <form onSubmit={handleAddLeave} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Personel Seç</label>
                <select 
                  required 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
                  value={leaveForm.employeeName} 
                  onChange={e => setLeaveForm({...leaveForm, employeeName: e.target.value})}
                >
                  <option value="">Seçiniz</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.name}>{emp.name} - {emp.dept}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">İzin Tipi</label>
                <select 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
                  value={leaveForm.type} 
                  onChange={e => setLeaveForm({...leaveForm, type: e.target.value})}
                >
                  <option value="Yıllık">Yıllık İzin</option>
                  <option value="Hastalık">Hastalık İzni</option>
                  <option value="Mazeret">Mazeret İzni</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç Tarihi</label>
                  <input 
                    required 
                    type="date" 
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
                    value={leaveForm.startDate} 
                    onChange={e => setLeaveForm({...leaveForm, startDate: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bitiş Tarihi</label>
                  <input 
                    required 
                    type="date" 
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
                    value={leaveForm.endDate} 
                    onChange={e => setLeaveForm({...leaveForm, endDate: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">İzin Sebebi</label>
                <textarea 
                  required 
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 outline-none resize-none"
                  placeholder="İzin sebebini açıklayın..."
                  value={leaveForm.reason} 
                  onChange={e => setLeaveForm({...leaveForm, reason: e.target.value})}
                />
              </div>
              <button 
                type="submit" 
                className="w-full py-3 rounded-xl text-white font-bold shadow-lg mt-2 bg-orange-600 hover:bg-orange-700 transition"
              >
                İzin Talebini Oluştur
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}