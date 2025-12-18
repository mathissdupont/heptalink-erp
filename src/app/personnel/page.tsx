"use client";
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Plus, Search, X, User, Calendar, Clock, Briefcase, Phone, Mail, Filter, Edit, Trash2, CheckCircle } from 'lucide-react';

type Employee = {
  id: number;
  name: string;
  dept: string;
  role: string;
  phone: string;
  email: string;
  salary: string;
  salaryPaymentDay: number;
  status: 'Aktif' | 'İzinli' | 'Pasif';
  type: string;
  hireDate: string;
};

// API response types
interface ApiEmployee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  department: string;
  position: string;
  salary: number;
  startDate: string;
  status: string;
  workType?: string;
  isShiftWorker?: number;
  salaryPaymentDay?: number; // Backend'den gelmeyebilir, default 1 kullanılacak
}

interface ApiLeave {
  id: number;
  employeeId: number;
  startDate: string;
  endDate: string;
  type: string;
  status: string;
  reason?: string;
  employee?: {
    firstName: string;
    lastName: string;
    department?: string;
    position?: string;
  };
}

interface ApiShift {
  id: number;
  employeeId: number;
  date: string;
  startTime: string;
  endTime: string;
  type: string;
  notes?: string;
}

type Leave = {
  id: number;
  employeeName: string;
  type: 'Yıllık' | 'Mazeret' | 'Hastalık';
  startDate: string;
  endDate: string;
  days: number;
  status: 'Beklemede' | 'Onaylandı' | 'Reddedildi' | 'İptal';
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

  const getToken = () =>
  typeof window === "undefined"
    ? null
    : (localStorage.getItem("token") || localStorage.getItem("admin_token"));

  async function fetchWithAuth(input: RequestInfo, init: RequestInit = {}) {
    const token = getToken();
    const headers = new Headers(init.headers || {});
    if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);

    const res = await fetch(input, { ...init, headers });
    if (res.status === 401) {
      // login'e at + geri dönüş için redirect paramı koy
      const returnTo = encodeURIComponent(window.location.pathname);
      window.location.href = `/login?returnTo=${returnTo}`;
      throw new Error("Unauthorized");
    }
    return res;
  }

// Backend Personnel servisi çağrısı
const RAW = process.env.NEXT_PUBLIC_PERSONNEL_API_URL || 'http://localhost:5000';
const API_BASE = RAW.endsWith('/api/personnel')
  ? RAW
  : `${RAW.replace(/\/$/, '')}/api/personnel`;
  const [activeTab, setActiveTab] = useState<'list' | 'shifts' | 'leaves'>('list');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('Pazartesi');
  const [selectedPeriod, setSelectedPeriod] = useState<ShiftPeriod>('morning');
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, active: 0, onLeave: 0, terminated: 0 });
  const [presets, setPresets] = useState<Array<{ id: number; name: string; startTime: string; endTime: string; isActive?: number | boolean; color?: string }>>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<number | null>(null);
  const [autoPlanStart, setAutoPlanStart] = useState<string>('');
  const [autoPlanEnd, setAutoPlanEnd] = useState<string>('');
  const [autoPlanLoading, setAutoPlanLoading] = useState<boolean>(false);
  const [autoPlanResult, setAutoPlanResult] = useState<{ created: number; skipped: number } | null>(null);
  const [newPreset, setNewPreset] = useState<{ name: string; startTime: string; endTime: string; color?: string; isActive: boolean }>({ name: '', startTime: '08:00', endTime: '16:00', color: '#3B82F6', isActive: true });
  const [manualShift, setManualShift] = useState<{ employeeId: number | '' ; date: string; startTime: string; endTime: string; notes?: string }>({ employeeId: '', date: '', startTime: '08:00', endTime: '16:00', notes: '' });
  const [searchQuery, setSearchQuery] = useState<string>('');

  // --- API DATA ---
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Fetch employees from API
  const fetchEmployees = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/employees`, {
        cache: 'no-store',
        next: { revalidate: 0 }
      });

      const response = await res.json();
      const data: ApiEmployee[] = response.data || [];
      
      const mappedEmployees = data.map((emp) => ({
        id: emp.id,
        name: `${emp.firstName} ${emp.lastName}`,
        dept: emp.department,
        role: emp.position,
        phone: emp.phone || 'N/A',
        email: emp.email,
        salary: emp.salary.toString(),
        salaryPaymentDay: emp.salaryPaymentDay || 1,
        status: emp.status === 'ACTIVE' ? 'Aktif' as const : emp.status === 'ON_LEAVE' ? 'İzinli' as const : 'Pasif' as const,
        type: emp.workType || (emp.isShiftWorker ? 'Vardiyalı' : 'Tam Zamanlı'),
        hireDate: emp.startDate.split('T')[0]
      }));
      
      setEmployees([...mappedEmployees]);
    } catch (error) {
      console.error('Employees fetch error:', error);
    }
  };

  // Fetch stats from API
  const fetchStats = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/employees/stats`);
      const response = await res.json();
      const data = response.data || response;
      setStats(data);
    } catch (error) {
      console.error('Stats fetch error:', error);
    }
  };

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchEmployees(), fetchStats(), fetchLeaves(), fetchPresets()]);
      setIsLoading(false);
    };
    loadData();
  }, []);

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [shiftStartDate, setShiftStartDate] = useState<string>('');
  const [shiftEndDate, setShiftEndDate] = useState<string>('');

  // Fetch shifts from API
  const fetchShifts = async () => {
    try {
      const qs = shiftStartDate && shiftEndDate ? `?startDate=${encodeURIComponent(shiftStartDate)}&endDate=${encodeURIComponent(shiftEndDate)}` : '';
      const res = await fetchWithAuth(`${API_BASE}/shifts${qs}`);
      const response = await res.json();
      const items: ApiShift[] = response.data || [];

      // Deterministic weekday mapping to avoid locale SSR/client mismatch
      const weekdayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
      const normalizeDay = (d: string) => {
        // Treat input as ISO date; use UTC to keep consistent across envs
        const dayIdx = new Date(`${d}T00:00:00Z`).getUTCDay();
        return weekdayNames[dayIdx] || 'Pazartesi';
      };

      // Initialize container for unique days
      const dayMap: Record<string, { day: string; morning: string[]; evening: string[]; night: string[] }> = {};

      // Helper to resolve employee name
      const nameById: Record<number, string> = Object.fromEntries(
        employees.map(e => [e.id, e.name])
      );

      // Classify period by startTime
      const classifyPeriod = (startTime: string, endTime: string): 'morning' | 'evening' | 'night' => {
        // Basic rules; adjust if you use different presets
        if (startTime === '08:00' && endTime === '16:00') return 'morning';
        if (startTime === '16:00' && endTime === '00:00') return 'evening';
        if (startTime === '00:00' && endTime === '08:00') return 'night';
        // Fallback by numeric comparison
        const [sh] = startTime.split(':').map(Number);
        if (sh >= 6 && sh < 14) return 'morning';
        if (sh >= 14 && sh < 22) return 'evening';
        return 'night';
      };

      for (const s of items) {
        const day = normalizeDay(s.date);
        if (!dayMap[day]) {
          dayMap[day] = { day, morning: [], evening: [], night: [] };
        }
        const period = classifyPeriod(s.startTime, s.endTime);
        const name = nameById[s.employeeId] || `#${s.employeeId}`;
        dayMap[day][period] = Array.from(new Set([...dayMap[day][period], name]));
      }

      // Sort days in weekday order
      const order = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
      const result = Object.values(dayMap).sort((a, b) => order.indexOf(a.day) - order.indexOf(b.day));
      setShifts(result);
    } catch (error) {
      console.error('Shifts fetch error:', error);
    }
  };

  const [leaves, setLeaves] = useState<Leave[]>([]);

  // Fetch leaves from API
  const fetchLeaves = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/leaves`);
      const response = await res.json();
      const data: ApiLeave[] = response.data || [];
      setLeaves(data.map((leave) => ({
        id: leave.id,
        employeeName: `${leave.employee?.firstName || ''} ${leave.employee?.lastName || ''}`.trim() || 'Unknown',
        type: leave.type === 'ANNUAL' ? 'Yıllık' as const : leave.type === 'SICK' ? 'Hastalık' as const : 'Mazeret' as const,
        startDate: leave.startDate.split('T')[0],
        endDate: leave.endDate.split('T')[0],
        days: Math.ceil((new Date(leave.endDate).getTime() - new Date(leave.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1,
        status: leave.status === 'APPROVED' ? 'Onaylandı' as const : leave.status === 'REJECTED' ? 'Reddedildi' as const : leave.status === 'CANCELLED' ? 'İptal' as const : 'Beklemede' as const,
        reason: leave.reason || 'Sebep belirtilmedi'
      })));
    } catch (error) {
      console.error('Leaves fetch error:', error);
    }
  };

  // Fetch active shift presets
  const fetchPresets = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/presets?activeOnly=true`);
      const response = await res.json();
      const data = response.data || [];
      setPresets(data);
      if (data.length > 0) setSelectedPresetId(data[0].id);
    } catch (error) {
      console.error('Shift presets fetch error:', error);
    }
  };

  const createPreset = async () => {
    if (!newPreset.name) return alert('Şablon adı zorunlu');
    try {
      const res = await fetchWithAuth(`${API_BASE}/presets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPreset)
      });
      const json = await res.json();
      if (!res.ok) return alert(json?.message || 'Şablon oluşturulamadı');
      setNewPreset({ name: '', startTime: '08:00', endTime: '16:00', color: '#3B82F6', isActive: true });
      await fetchPresets();
    } catch (err) {
      console.error('Create preset error:', err);
      alert('Şablon oluşturulamadı');
    }
  };

  const togglePresetActive = async (presetId: number, currentActive: boolean) => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/presets/${presetId}/toggle`, {
        method: 'PUT'
      });
      if (!res.ok) {
        const j = await res.json();
        return alert(j?.message || 'Şablon güncellenemedi');
      }
      await fetchPresets();
    } catch (err) {
      console.error('Toggle preset error:', err);
    }
  };

  const deletePreset = async (presetId: number) => {
    if (!confirm('Bu şablonu silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetchWithAuth(`${API_BASE}/presets/${presetId}`, { method: 'DELETE' });
      if (!res.ok) {
        const j = await res.json();
        return alert(j?.message || 'Şablon silinemedi');
      }
      await fetchPresets();
    } catch (err) {
      console.error('Delete preset error:', err);
    }
  };

  const createManualShift = async () => {
    if (!manualShift.employeeId || !manualShift.date) return alert('Çalışan ve tarih zorunlu');
    try {
      const res = await fetchWithAuth(`${API_BASE}/shifts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: manualShift.employeeId,
          date: manualShift.date,
          startTime: manualShift.startTime,
          endTime: manualShift.endTime,
          type: 'CUSTOM',
          notes: manualShift.notes || null
        })
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 409) return alert('Bu saat aralığında çakışma var');
        return alert(json?.message || 'Vardiya oluşturulamadı');
      }
      setManualShift({ employeeId: '', date: '', startTime: '08:00', endTime: '16:00', notes: '' });
      await fetchShifts();
    } catch (err) {
      console.error('Create manual shift error:', err);
      alert('Vardiya oluşturulamadı');
    }
  };

  // --- FORM STATE ---
  const [formData, setFormData] = useState({
    name: '', dept: '', role: '', phone: '', email: '', salary: '', salaryPaymentDay: 1, type: 'Tam Zamanlı', hireDate: ''
  });

  const [leaveForm, setLeaveForm] = useState({
    employeeName: '', type: 'Yıllık', startDate: '', endDate: '', reason: ''
  });

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const [firstName, ...lastNameParts] = formData.name.split(' ');
      const lastName = lastNameParts.join(' ') || firstName;
      
      const payload = {
        firstName,
        lastName,
        email: formData.email,
        phone: formData.phone,
        department: formData.dept,
        position: formData.role,
        salary: parseFloat(formData.salary),
        salaryPaymentDay: parseInt(formData.salaryPaymentDay.toString()),
        startDate: formData.hireDate,
        status: 'ACTIVE',
        workType: formData.type,
        isShiftWorker: formData.type === 'Vardiyalı'
      };

      const url = selectedEmployee ? `${API_BASE}/employees/${selectedEmployee.id}` : `${API_BASE}/employees`;
      const res = await fetchWithAuth(url, {
        method: selectedEmployee ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        const result = await res.json();
        await fetchEmployees();
        await fetchStats();
        handleCloseModal();
      } else {
        const error = await res.json();
        const errorMessage = error.error || error.message || 'Personel kaydedilirken hata oluştu!';
        alert(`⚠️ HATA: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Add employee error:', error);
      alert('Personel eklenirken hata oluştu!');
    }
  };

  const handleDeleteEmployee = async (id: number) => {
    if (confirm('Bu personeli silmek istediğinize emin misiniz?')) {
      try {
        const res = await fetchWithAuth(`${API_BASE}/employees/${id}`, { method: "DELETE" });
        if (res.ok) {
          await fetchEmployees();
          await fetchStats();
        }
      } catch (error) {
        console.error('Delete employee error:', error);
        alert('Personel silinirken hata oluştu!');
      }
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
      salaryPaymentDay: emp.salaryPaymentDay,
      type: emp.type,
      hireDate: emp.hireDate
    });
    setIsModalOpen(true);
  };

  const handleAddLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const employee = employees.find(emp => emp.name === leaveForm.employeeName);
      if (!employee) return;

      const typeMap: Record<string, string> = { 'Yıllık': 'ANNUAL', 'Hastalık': 'SICK', 'Mazeret': 'UNPAID' };
      
      const res = await fetchWithAuth(`${API_BASE}/leaves`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: employee.id,
          startDate: leaveForm.startDate,
          endDate: leaveForm.endDate,
          type: typeMap[leaveForm.type],
          reason: leaveForm.reason
        })
      });

      if (res.ok) {
        await fetchLeaves();
        await fetchEmployees();
        setIsLeaveModalOpen(false);
        setLeaveForm({ employeeName: '', type: 'Yıllık', startDate: '', endDate: '', reason: '' });
      }
    } catch (error) {
      console.error('Add leave error:', error);
      alert('İzin talebi oluşturulurken hata oluştu!');
    }
  };

  const handleLeaveAction = async (id: number, action: 'Onaylandı' | 'Reddedildi') => {
    try {
      const statusMap: Record<string, string> = { 'Onaylandı': 'APPROVED', 'Reddedildi': 'REJECTED' };
      
      const res = await fetchWithAuth(`${API_BASE}/leaves/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: statusMap[action]
        })
      });

      if (res.ok) {
        await fetchLeaves();
        await fetchEmployees();
        await fetchStats();
      }
    } catch (error) {
      console.error('Leave action error:', error);
      alert('İzin durumu güncellenirken hata oluştu!');
    }
  };

  const handleCancelLeave = async (id: number) => {
    if (!confirm('Bu izni iptal etmek istediğinize emin misiniz?')) return;
    
    try {
      const res = await fetchWithAuth(`${API_BASE}/leaves/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'CANCELLED'
        })
      });

      if (res.ok) {
        await fetchLeaves();
        await fetchEmployees();
        await fetchStats();
      }
    } catch (error) {
      console.error('Cancel leave error:', error);
      alert('İzin iptal edilirken hata oluştu!');
    }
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

  // Handle modal close with form reset
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedEmployee(null);
    setFormData({ name: '', dept: '', role: '', phone: '', email: '', salary: '', salaryPaymentDay: 1, type: 'Tam Zamanlı', hireDate: '' });
  }, []);

  // Filtered employees based on search query (memoized)
  const filteredEmployees = useMemo(() => {
    if (!searchQuery.trim()) return employees;
    const query = searchQuery.toLowerCase();
    return employees.filter(emp => (
      emp.name.toLowerCase().includes(query) ||
      emp.dept.toLowerCase().includes(query) ||
      emp.role.toLowerCase().includes(query) ||
      emp.email.toLowerCase().includes(query) ||
      emp.phone.toLowerCase().includes(query)
    ));
  }, [employees, searchQuery]);

  // Filtered leaves based on search query (memoized)
  const filteredLeaves = useMemo(() => {
    if (!searchQuery.trim()) return leaves;
    const query = searchQuery.toLowerCase();
    return leaves.filter(leave => (
      leave.employeeName.toLowerCase().includes(query) ||
      leave.type.toLowerCase().includes(query) ||
      leave.reason.toLowerCase().includes(query)
    ));
  }, [leaves, searchQuery]);

  return (
    <DashboardLayout title="Personel Yönetimi">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Toplam Personel</p>
            <h3 className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '...' : stats.total}</h3>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><User size={24} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Aktif</p>
            <h3 className="text-3xl font-bold text-green-600 mt-1">{isLoading ? '...' : stats.active}</h3>
          </div>
          <div className="p-3 bg-green-50 text-green-600 rounded-xl"><Clock size={24} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">İzinli</p>
            <h3 className="text-3xl font-bold text-orange-500 mt-1">
              {isLoading ? '...' : stats.onLeave}
            </h3>
          </div>
          <div className="p-3 bg-orange-50 text-orange-600 rounded-xl"><Calendar size={24} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Aylık Maaş Yükü</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">
              {isLoading ? '...' : `₺${employees.reduce((acc, curr) => acc + Number(curr.salary), 0)}`}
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
                <input 
                  type="text" 
                  placeholder="Ara..." 
                  className="pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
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
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Maaş / Ödeme Günü</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Pozisyon</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">İşe Giriş</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Durum</th>
                <th className="px-6 py-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredEmployees.map((emp) => (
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
                    <div className="text-sm font-mono font-bold text-gray-900">{emp.salary} ₺</div>
                    <div className="text-xs text-blue-600 font-medium">Ödeme: Her ayın {emp.salaryPaymentDay || 1}.günü</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 font-medium">{emp.dept}</div>
                    <div className="text-xs text-gray-500">{emp.role}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 font-mono">{emp.hireDate}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full ${emp.status === 'Aktif' ? 'bg-green-100 text-green-700' : emp.status === 'İzinli' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>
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
              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    <User size={48} className="mx-auto mb-3 text-gray-300" />
                    <p className="font-bold">{searchQuery ? 'Arama sonucu bulunamadı' : 'Henüz personel bulunmuyor'}</p>
                    <p className="text-sm mt-1">{searchQuery ? 'Farklı bir arama terimi deneyin' : 'Yeni personel eklemek için yukarıdaki butonu kullanın'}</p>
                  </td>
                </tr>
              )}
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
                {/* Preset Manager */}
                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="font-bold mb-2">Vardiya Şablonları</div>
                    <div className="space-y-2">
                      {presets.length === 0 && (
                        <div className="text-sm text-gray-500">Aktif şablon yok</div>
                      )}
                      {presets.map(p => (
                        <div key={p.id} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <div className="font-bold text-sm">{p.name}</div>
                            <div className="text-xs text-gray-600">{p.startTime} — {p.endTime}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              className="px-2 py-1 text-xs border rounded"
                              onClick={() => togglePresetActive(p.id, Boolean(p.isActive))}
                            >
                              {p.isActive ? 'Pasifleştir' : 'Aktifleştir'}
                            </button>
                            <button
                              className="px-2 py-1 text-xs border rounded text-red-600"
                              onClick={() => deletePreset(p.id)}
                            >
                              Sil
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <input className="border rounded px-2 py-1" placeholder="Şablon adı" value={newPreset.name} onChange={(e) => setNewPreset({ ...newPreset, name: e.target.value })} />
                      <input className="border rounded px-2 py-1" placeholder="Renk (#hex)" value={newPreset.color} onChange={(e) => setNewPreset({ ...newPreset, color: e.target.value })} />
                      <input className="border rounded px-2 py-1" type="time" value={newPreset.startTime} onChange={(e) => setNewPreset({ ...newPreset, startTime: e.target.value })} />
                      <input className="border rounded px-2 py-1" type="time" value={newPreset.endTime} onChange={(e) => setNewPreset({ ...newPreset, endTime: e.target.value })} />
                      <div className="col-span-2">
                        <button className="bg-gray-800 text-white px-4 py-2 rounded" onClick={createPreset}>Şablon Oluştur</button>
                      </div>
                    </div>
                  </div>
                  {/* Manual Shift Creation */}
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="font-bold mb-2">Manuel Vardiya Oluştur</div>
                    <div className="grid grid-cols-2 gap-2">
                      <select className="border rounded px-2 py-1" value={manualShift.employeeId} onChange={(e) => setManualShift({ ...manualShift, employeeId: Number(e.target.value) })}>
                        <option value="">Çalışan seçin</option>
                        {employees.map(e => (
                          <option key={e.id} value={e.id}>{e.name}</option>
                        ))}
                      </select>
                      <input className="border rounded px-2 py-1" type="date" value={manualShift.date} onChange={(e) => setManualShift({ ...manualShift, date: e.target.value })} />
                      <input className="border rounded px-2 py-1" type="time" value={manualShift.startTime} onChange={(e) => setManualShift({ ...manualShift, startTime: e.target.value })} />
                      <input className="border rounded px-2 py-1" type="time" value={manualShift.endTime} onChange={(e) => setManualShift({ ...manualShift, endTime: e.target.value })} />
                      <input className="border rounded px-2 py-1 col-span-2" placeholder="Not (opsiyonel)" value={manualShift.notes} onChange={(e) => setManualShift({ ...manualShift, notes: e.target.value })} />
                      <div className="col-span-2">
                        <button className="bg-blue-600 text-white px-4 py-2 rounded" onClick={createManualShift}>Vardiya Oluştur</button>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Date range filter for shifts */}
                <div className="flex flex-wrap items-end gap-3 mb-4">
                  <div className="flex flex-col">
                    <label className="text-sm text-gray-700 mb-1">Başlangıç Tarihi</label>
                    <input type="date" className="border rounded px-3 py-2" value={shiftStartDate} onChange={(e) => setShiftStartDate(e.target.value)} />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-sm text-gray-700 mb-1">Bitiş Tarihi</label>
                    <input type="date" className="border rounded px-3 py-2" value={shiftEndDate} onChange={(e) => setShiftEndDate(e.target.value)} />
                  </div>
                  <div>
                    <button
                      className="bg-gray-800 text-white px-4 py-2 rounded"
                      onClick={fetchShifts}
                    >
                      Filtreyi Uygula
                    </button>
                  </div>
                </div>
                {/* Auto planning controls */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div className="flex flex-col">
                      <label className="text-sm text-blue-900 mb-1">Vardiya Şablonu</label>
                      <select
                        className="border rounded px-3 py-2"
                        value={selectedPresetId ?? ''}
                        onChange={(e) => setSelectedPresetId(Number(e.target.value))}
                      >
                        {presets.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.startTime}-{p.endTime})
                          </option>
                        ))}
                        {presets.length === 0 && <option value="">Şablon yok</option>}
                      </select>
                    </div>
                    <div className="flex flex-col">
                      <label className="text-sm text-blue-900 mb-1">Başlangıç Tarihi</label>
                      <input
                        type="date"
                        className="border rounded px-3 py-2"
                        value={autoPlanStart}
                        onChange={(e) => setAutoPlanStart(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-sm text-blue-900 mb-1">Bitiş Tarihi</label>
                      <input
                        type="date"
                        className="border rounded px-3 py-2"
                        value={autoPlanEnd}
                        onChange={(e) => setAutoPlanEnd(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-col">
                      <button
                        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
                        onClick={async () => {
                          if (!selectedPresetId) return alert('Lütfen şablon seçin');
                          if (!autoPlanStart || !autoPlanEnd) return alert('Tarih aralığı seçin');
                          setAutoPlanLoading(true);
                          setAutoPlanResult(null);
                          try {
                            const res = await fetchWithAuth(`${API_BASE}/shifts/auto-plan`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ presetId: selectedPresetId, startDate: autoPlanStart, endDate: autoPlanEnd, onlyShiftWorkers: true })
                            });
                            const json = await res.json();
                            if (!res.ok) {
                              alert(json?.error || 'Otomatik planlama başarısız');
                            } else {
                              setAutoPlanResult(json.data || null);
                              // Optionally refresh shifts
                              await fetchShifts();
                            }
                          } catch (err) {
                            console.error('Auto plan error:', err);
                            alert('Otomatik planlama sırasında hata oluştu');
                          } finally {
                            setAutoPlanLoading(false);
                          }
                        }}
                        disabled={autoPlanLoading}
                      >
                        {autoPlanLoading ? 'Planlanıyor...' : 'Planla'}
                      </button>
                    </div>
                  </div>
                  {autoPlanResult && (
                    <div className="text-sm text-blue-900 mt-3">
                      Oluşturulan: {autoPlanResult.created} • Atlanan (çakışma): {autoPlanResult.skipped}
                    </div>
                  )}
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
                    {filteredLeaves.map((leave) => (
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
                                                leave.status === 'İptal' ? 'text-gray-600' :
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
                                {(leave.status === 'Onaylandı' || leave.status === 'Reddedildi') && (
                                    <div className="ml-4">
                                        <button
                                            onClick={() => handleCancelLeave(leave.id)}
                                            className="p-2 bg-yellow-50 text-yellow-600 hover:bg-yellow-100 rounded-lg transition"
                                            title="İptal Et"
                                        >
                                            <X size={20} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    {filteredLeaves.length === 0 && (
                        <div className="text-center py-12 text-gray-500">
                            <Calendar size={48} className="mx-auto mb-3 text-gray-300" />
                            <p className="font-bold">{searchQuery ? 'Arama sonucu bulunamadı' : 'Henüz izin talebi bulunmuyor'}</p>
                            <p className="text-sm">{searchQuery ? 'Farklı bir arama terimi deneyin' : 'Yeni izin talebi oluşturmak için yukarıdaki butonu kullanın'}</p>
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>

      {/* ADD/EDIT EMPLOYEE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={handleCloseModal}>
          <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50">
                <div>
                  <h3 className="font-bold text-lg text-gray-800">{selectedEmployee ? 'Personel Düzenle' : 'Yeni Personel Kartı'}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{selectedEmployee ? 'Personel bilgilerini güncelleyin' : 'Tüm bilgileri eksiksiz doldurun'}</p>
                </div>
                <button onClick={handleCloseModal} className="p-2 hover:bg-gray-100 rounded-lg transition"><X className="text-gray-400 hover:text-red-500 transition"/></button>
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
                  <label className="block text-sm font-bold text-gray-700 mb-1">Vardiyalı Çalışan</label>
                  <select className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={formData.type}
                    onChange={e => setFormData({...formData, type: e.target.value})}
                  >
                    <option value="Tam Zamanlı">Hayır (Tam Zamanlı)</option>
                    <option value="Vardiyalı">Evet (Vardiyalı)</option>
                  </select>
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Maaş (₺)</label>
                    <input type="number" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                        value={formData.salary} onChange={e => setFormData({...formData, salary: e.target.value})} />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Maaş Ödeme Günü (1-31)</label>
                    <input 
                        type="number" 
                        min="1" 
                        max="31" 
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                        placeholder="Örn: 15"
                        value={String(formData.salaryPaymentDay)} 
                        onChange={e => setFormData({...formData, salaryPaymentDay: parseInt(e.target.value) || 1})} 
                    />
                    <p className="text-xs text-gray-500 mt-1">Her ayın bu günü otomatik maaş ödenir</p>
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">İşe Giriş Tarihi</label>
                    <input type="date" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.hireDate} onChange={e => setFormData({...formData, hireDate: e.target.value})} />
                </div>
                <div className="col-span-2 pt-4">
                    <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg">{selectedEmployee ? 'Değişiklikleri Kaydet' : 'Kaydet ve Personeli Oluştur'}</button>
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
                      <p className="text-xs mt-1">Personel eklerken &quot;Vardiyalı&quot; tipini seçin</p>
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
