"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { 
  ArrowRight, 
  ShieldCheck, 
  Zap, 
  BarChart3, 
  Globe, 
  LayoutGrid,
  Users,
  CheckCircle2,
  Menu,
  LayoutDashboard,
  Wallet,
  Settings,
  TrendingUp,
  MoreHorizontal,
  Bell,
  Search,
  Package
} from 'lucide-react';

// Login sayfasında kullandığımız logo yolu
const LOGO_PATH = "/images/logo-white.png"; 

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-cyan-500/20 selection:text-cyan-800 overflow-x-hidden">
      
      {/* --- BACKGROUND FX --- */}
      {/* Bu katman z-0 olduğu için her şeyin arkasında kalmalı */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div 
          className="absolute inset-0 opacity-[0.4]" 
          style={{ 
            backgroundImage: `linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)`, 
            backgroundSize: '50px 50px' 
          }} 
        />
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-400/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-cyan-400/10 rounded-full blur-[100px]" />
      </div>

      {/* --- NAVBAR --- */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl border-b border-slate-200/60 supports-[backdrop-filter]:bg-white/60">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="relative flex items-center justify-center w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg shadow-md shadow-blue-500/20 p-1.5 group-hover:scale-105 transition-transform duration-300">
               <Image
                 src={LOGO_PATH}
                 alt="Heptalink Logo"
                 width={40} 
                 height={40}
                 className="object-contain w-full h-full drop-shadow-sm"
               />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">Heptalink<span className="text-cyan-500">.</span></span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-500">
            <a href="#features" className="hover:text-cyan-600 transition-colors">Özellikler</a>
            <a href="#solutions" className="hover:text-cyan-600 transition-colors">Çözümler</a>
            <a href="#pricing" className="hover:text-cyan-600 transition-colors">Paketler</a>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-bold text-slate-600 hover:text-cyan-600 transition px-3 py-2">
              Giriş Yap
            </Link>
            <Link href="/register" className="hidden sm:flex bg-slate-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800 transition shadow-lg shadow-slate-900/20 active:scale-95 items-center gap-2 group">
              Ücretsiz Dene <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform"/>
            </Link>
            <button className="md:hidden p-2 text-slate-600">
                <Menu size={24} />
            </button>
          </div>
        </div>
      </nav>

      {/* --- HERO SECTION --- */}
      <header className="relative pt-40 pb-20 px-6 z-10">
        <div className="max-w-5xl mx-auto text-center">
          
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 shadow-sm px-4 py-1.5 rounded-full text-xs font-bold text-slate-600 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <span className="flex h-2 w-2 rounded-full bg-cyan-500 animate-pulse"></span>
            Heptapus Group Sunar!
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 leading-[1.1] tracking-tight mb-6 animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-backwards delay-100">
            İşletmenizi <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-blue-600">Geleceğe</span><br />
            Tek Platformda Taşıyın.
          </h1>

          <p className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed font-medium animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-backwards delay-200">
            Personel, stok, satış ve finans süreçleriniz artık kopuk değil. Modüler yapısı ve güçlü analiz araçlarıyla kontrolü ele alın.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20 animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-backwards delay-300">
            <Link href="/register" className="w-full sm:w-auto bg-gradient-to-r from-cyan-600 to-blue-600 text-white px-8 py-4 rounded-2xl text-lg font-bold hover:shadow-xl hover:shadow-cyan-500/30 transition-all flex items-center justify-center gap-2 transform hover:-translate-y-1">
              Hemen Başlayın
            </Link>
            <Link href="/demo" className="w-full sm:w-auto bg-white border border-slate-200 text-slate-600 px-8 py-4 rounded-2xl text-lg font-bold hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-2">
              Demoyu İncele
            </Link>
          </div>

          {/* --- 3D MOCKUP DASHBOARD --- */}
          <div className="relative mx-auto max-w-5xl perspective-[2000px] group">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[50%] bg-cyan-500/30 blur-[100px] rounded-full"></div>
            
            <div className="relative bg-white border border-slate-200/80 rounded-t-3xl shadow-2xl shadow-slate-200/50 p-2 transform rotate-x-12 group-hover:rotate-x-0 transition-transform duration-1000 ease-out origin-bottom overflow-hidden ring-1 ring-slate-900/5">
                
                <div className="absolute top-0 left-0 right-0 h-10 bg-slate-50 border-b border-slate-100 flex items-center justify-between px-4 z-20">
                    <div className="flex gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-400/80 border border-red-500/20"></div>
                        <div className="w-3 h-3 rounded-full bg-amber-400/80 border border-amber-500/20"></div>
                        <div className="w-3 h-3 rounded-full bg-green-400/80 border border-green-500/20"></div>
                    </div>
                    <div className="hidden sm:flex items-center gap-2 bg-white border border-slate-200 rounded-md px-3 py-1 w-64">
                        <Search size={12} className="text-slate-400"/>
                        <div className="text-[10px] text-slate-400">Heptalink&apos;te Ara...</div>
                    </div>
                    <div className="flex gap-3">
                        <Bell size={14} className="text-slate-400" />
                        <div className="w-4 h-4 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"></div>
                    </div>
                </div>

                <div className="bg-slate-50/50 pt-14 pb-6 px-6 min-h-[450px] md:min-h-[550px] grid grid-cols-12 gap-6 font-sans">
                    <div className="hidden md:flex col-span-2 flex-col gap-1 pr-2 border-r border-slate-100">
                        <div className="flex items-center gap-3 text-cyan-700 bg-cyan-50 px-3 py-2 rounded-lg font-semibold text-xs mb-2">
                           <LayoutDashboard size={16} /> <span>Panel</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-500 hover:text-slate-800 hover:bg-white px-3 py-2 rounded-lg font-medium text-xs transition-colors cursor-default">
                           <Wallet size={16} /> <span>Finans</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-500 hover:text-slate-800 hover:bg-white px-3 py-2 rounded-lg font-medium text-xs transition-colors cursor-default">
                           <Users size={16} /> <span>Personel</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-500 hover:text-slate-800 hover:bg-white px-3 py-2 rounded-lg font-medium text-xs transition-colors cursor-default">
                           <Package size={16} /> <span>Stok</span>
                        </div>
                        <div className="mt-auto flex items-center gap-3 text-slate-500 hover:text-slate-800 hover:bg-white px-3 py-2 rounded-lg font-medium text-xs transition-colors cursor-default">
                           <Settings size={16} /> <span>Ayarlar</span>
                        </div>
                    </div>

                    <div className="col-span-12 md:col-span-10 grid grid-cols-3 gap-6">
                        <div className="col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-6">
                            <div className="bg-white p-5 rounded-2xl shadow-[0_2px_10px_-2px_rgba(0,0,0,0.05)] border border-slate-100 flex flex-col justify-between h-28 group/card hover:border-cyan-200 transition-colors">
                                <div className="flex justify-between items-start">
                                    <div className="p-2 bg-green-50 rounded-lg text-green-600">
                                        <TrendingUp size={18} />
                                    </div>
                                    <MoreHorizontal size={16} className="text-slate-300"/>
                                </div>
                                <div>
                                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Aylık Ciro</h3>
                                    <div className="flex items-end gap-2">
                                        <span className="text-2xl font-bold text-slate-800">₺245.8K</span>
                                        <span className="text-[10px] font-bold text-green-500 bg-green-50 px-1.5 py-0.5 rounded-full mb-1">+12%</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="bg-white p-5 rounded-2xl shadow-[0_2px_10px_-2px_rgba(0,0,0,0.05)] border border-slate-100 flex flex-col justify-between h-28 group/card hover:border-blue-200 transition-colors">
                                <div className="flex justify-between items-start">
                                    <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                                        <LayoutGrid size={18} />
                                    </div>
                                    <MoreHorizontal size={16} className="text-slate-300"/>
                                </div>
                                <div>
                                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Aktif Projeler</h3>
                                    <div className="flex items-end gap-2">
                                        <span className="text-2xl font-bold text-slate-800">34</span>
                                        <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded-full mb-1">Yeni: 4</span>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-5 rounded-2xl shadow-[0_2px_10px_-2px_rgba(0,0,0,0.05)] border border-slate-100 flex flex-col justify-between h-28 group/card hover:border-purple-200 transition-colors">
                                <div className="flex justify-between items-start">
                                    <div className="p-2 bg-purple-50 rounded-lg text-purple-600">
                                        <Users size={18} />
                                    </div>
                                    <MoreHorizontal size={16} className="text-slate-300"/>
                                </div>
                                <div>
                                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Ekip Üyeleri</h3>
                                    <div className="flex items-end gap-2">
                                        <span className="text-2xl font-bold text-slate-800">128</span>
                                        <div className="flex -space-x-1.5 mb-1 pl-2">
                                            <div className="w-4 h-4 rounded-full bg-slate-300 border border-white"></div>
                                            <div className="w-4 h-4 rounded-full bg-slate-400 border border-white"></div>
                                            <div className="w-4 h-4 rounded-full bg-slate-500 border border-white"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="col-span-3 md:col-span-2 bg-white p-6 rounded-2xl shadow-[0_2px_10px_-2px_rgba(0,0,0,0.05)] border border-slate-100 min-h-[250px] flex flex-col">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h3 className="font-bold text-slate-800">Satış Analizi</h3>
                                    <p className="text-xs text-slate-400">Son 7 günün performans verileri</p>
                                </div>
                                <div className="text-xs bg-slate-50 border border-slate-200 text-slate-500 px-2 py-1 rounded-md">
                                    Bu Hafta
                                </div>
                            </div>
                            
                            <div className="flex items-end justify-between h-full gap-4 px-2 pb-2 border-b border-slate-100 border-l ml-2 relative">
                                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-10">
                                    <div className="w-full h-px bg-slate-400"></div>
                                    <div className="w-full h-px bg-slate-400"></div>
                                    <div className="w-full h-px bg-slate-400"></div>
                                </div>

                                {[40, 70, 45, 90, 65, 85, 55].map((height, i) => (
                                    <div key={i} className="w-full bg-cyan-50 rounded-t-lg relative group/bar h-full flex items-end">
                                        <div 
                                            className="w-full bg-gradient-to-t from-cyan-500 to-blue-500 rounded-t-lg transition-all duration-1000 group-hover/bar:brightness-110"
                                            style={{ height: `${height}%` }}
                                        ></div>
                                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover/bar:opacity-100 transition-opacity whitespace-nowrap z-10">
                                            ₺{height * 100}.00
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between px-2 mt-2 text-[10px] text-slate-400 font-medium">
                                <span>Pzt</span><span>Sal</span><span>Çar</span><span>Per</span><span>Cum</span><span>Cmt</span><span>Paz</span>
                            </div>
                        </div>

                        <div className="col-span-3 md:col-span-1 bg-white p-5 rounded-2xl shadow-[0_2px_10px_-2px_rgba(0,0,0,0.05)] border border-slate-100 min-h-[250px] flex flex-col">
                             <h3 className="font-bold text-slate-800 mb-4 text-sm">Son İşlemler</h3>
                             
                             <div className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">AY</div>
                                    <div className="flex-1">
                                        <div className="text-xs font-bold text-slate-700">Ahmet Yılmaz</div>
                                        <div className="text-[10px] text-slate-400">Premium Plan</div>
                                    </div>
                                    <div className="text-xs font-bold text-green-600">+₺450</div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xs">SK</div>
                                    <div className="flex-1">
                                        <div className="text-xs font-bold text-slate-700">Selin Kaya</div>
                                        <div className="text-[10px] text-slate-400">Yeni Üyelik</div>
                                    </div>
                                    <div className="text-xs font-bold text-green-600">+₺120</div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs">MÖ</div>
                                    <div className="flex-1">
                                        <div className="text-xs font-bold text-slate-700">Mehmet Öz</div>
                                        <div className="text-[10px] text-slate-400">Domain Yenileme</div>
                                    </div>
                                    <div className="text-xs font-bold text-slate-600">₺85</div>
                                </div>
                                <div className="flex items-center gap-3 opacity-60">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center font-bold text-xs">..</div>
                                    <div className="flex-1">
                                        <div className="h-2 w-20 bg-slate-100 rounded"></div>
                                    </div>
                                </div>
                             </div>

                             <div className="mt-auto pt-4 border-t border-slate-50">
                                <button className="w-full py-2 text-xs font-semibold text-cyan-600 bg-cyan-50 rounded-lg hover:bg-cyan-100 transition-colors">
                                    Tümünü Gör
                                </button>
                             </div>
                        </div>
                    </div>
                </div>

                <div className="absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-transparent pointer-events-none rounded-t-3xl"></div>
            </div>
          </div>
        </div>
      </header>

      {/* --- FEATURES (BENTO GRID) --- */}
      <section id="features" className="py-24 bg-white relative z-10">
        <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16 max-w-2xl mx-auto">
                <h2 className="text-sm font-bold text-cyan-600 uppercase tracking-widest mb-3">Yetenekler</h2>
                <h3 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
                    Karmaşıklığı <span className="text-slate-400 line-through decoration-red-400 decoration-2">Yönetin</span> Ortadan Kaldırın.
                </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="md:col-span-2 p-10 rounded-[2.5rem] bg-slate-50 border border-slate-100 hover:border-cyan-200 transition-all group overflow-hidden relative">
                    <div className="relative z-10">
                        <div className="w-12 h-12 bg-white rounded-2xl border border-slate-200 flex items-center justify-center mb-6 shadow-sm">
                            <LayoutGrid className="text-cyan-600" />
                        </div>
                        <h4 className="text-2xl font-bold text-slate-900 mb-3">Modüler Ekosistem</h4>
                        <p className="text-slate-500 max-w-md">Heptalink, ihtiyacınız olan modülleri seçip kullanabileceğiniz esnek bir yapı sunar. İK, Muhasebe ve CRM tek bir çatı altında.</p>
                    </div>
                    <div className="absolute right-[-50px] bottom-[-50px] w-64 h-64 bg-cyan-100 rounded-full blur-3xl opacity-50 group-hover:scale-125 transition-transform duration-700"></div>
                </div>

                <div className="md:row-span-2 p-10 rounded-[2.5rem] bg-slate-900 text-white relative overflow-hidden group">
                    <div className="relative z-10">
                         <div className="w-12 h-12 bg-slate-800 rounded-2xl border border-slate-700 flex items-center justify-center mb-6 shadow-sm">
                            <ShieldCheck className="text-cyan-400" />
                        </div>
                        <h4 className="text-2xl font-bold mb-3">Uçtan Uca Güvenlik</h4>
                        <p className="text-slate-400 text-sm leading-relaxed mb-6">
                            Verileriniz 256-bit şifreleme ile korunur. Rol tabanlı yetkilendirme ile kimin neyi görebileceğine siz karar verin.
                        </p>
                        <ul className="space-y-3">
                            <li className="flex items-center gap-2 text-sm text-slate-300"><CheckCircle2 size={16} className="text-cyan-500"/> Otomatik Yedekleme</li>
                            <li className="flex items-center gap-2 text-sm text-slate-300"><CheckCircle2 size={16} className="text-cyan-500"/> 2FA Doğrulama</li>
                            <li className="flex items-center gap-2 text-sm text-slate-300"><CheckCircle2 size={16} className="text-cyan-500"/> Audit Logları</li>
                        </ul>
                    </div>
                    <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-b from-transparent to-cyan-900/20 pointer-events-none"></div>
                </div>

                <div className="p-10 rounded-[2.5rem] bg-slate-50 border border-slate-100 hover:border-blue-200 transition-all group">
                    <div className="w-12 h-12 bg-white rounded-2xl border border-slate-200 flex items-center justify-center mb-6 shadow-sm">
                        <BarChart3 className="text-blue-600" />
                    </div>
                    <h4 className="text-xl font-bold text-slate-900 mb-2">Canlı Analitik</h4>
                    <p className="text-slate-500 text-sm">Veriye dayalı kararlar alın. Anlık grafikler ve raporlar elinizin altında.</p>
                </div>

                <div className="p-10 rounded-[2.5rem] bg-slate-50 border border-slate-100 hover:border-purple-200 transition-all group">
                    <div className="w-12 h-12 bg-white rounded-2xl border border-slate-200 flex items-center justify-center mb-6 shadow-sm">
                        <Users className="text-purple-600" />
                    </div>
                    <h4 className="text-xl font-bold text-slate-900 mb-2">Ekip Yönetimi</h4>
                    <p className="text-slate-500 text-sm">Personel performansını, izinleri ve görev dağılımını kolayca izleyin.</p>
                </div>

            </div>
        </div>
      </section>

      {/* --- CTA SECTION (DÜZELTİLDİ: relative z-10 eklendi) --- */}
      <section className="py-24 bg-slate-50 border-t border-slate-200 relative z-10">
        <div className="max-w-4xl mx-auto px-6 text-center">
             <div className="inline-block p-3 rounded-2xl bg-cyan-100 text-cyan-700 mb-6">
                <Zap size={32} />
             </div>
             <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">
                Denemeye Hazır mısınız?
             </h2>
             <p className="text-xl text-slate-500 mb-10">
                14 günlük ücretsiz deneme süresi ile Heptalink&apos;in gücünü keşfedin. Kredi kartı gerekmez.
             </p>
             <Link href="/register" className="inline-flex items-center justify-center px-10 py-5 text-lg font-bold text-white bg-slate-900 rounded-2xl hover:bg-slate-800 hover:scale-105 transition-all shadow-xl shadow-slate-900/20">
                Ücretsiz Hesabını Oluştur
             </Link>
        </div>
      </section>

      {/* --- FOOTER (DÜZELTİLDİ: relative z-10 eklendi) --- */}
      <footer className="py-16 px-6 bg-white border-t border-slate-200 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          
          <div className="flex flex-col items-center md:items-start gap-4">
             <div className="flex items-center gap-2">
                 <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-md flex items-center justify-center">
                    <span className="text-white font-bold text-lg">H</span>
                 </div>
                 <span className="text-xl font-bold text-slate-900">Heptalink.</span>
             </div>
             <p className="text-slate-400 text-sm text-center md:text-left">
                © 2025 Heptapus Group. Tüm hakları saklıdır.<br/>
                İzmir, Türkiye&apos;de sevgiyle geliştirildi.
             </p>
          </div>

          <div className="flex gap-8 text-sm font-semibold text-slate-500">
             <a href="#" className="hover:text-cyan-600 transition">Gizlilik</a>
             <a href="#" className="hover:text-cyan-600 transition">Şartlar</a>
             <a href="#" className="hover:text-cyan-600 transition">İletişim</a>
          </div>

          <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-cyan-100 hover:text-cyan-600 transition cursor-pointer">
                  <Globe size={18} />
              </div>
          </div>

        </div>
      </footer>

    </div>
  );
}