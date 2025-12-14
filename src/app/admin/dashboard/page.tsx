"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [error, setError] = useState("");

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_ADMIN_API_URL ?? "http://127.0.0.1:5000"}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                // backend'in beklediği body: { "email": "...", "password": "..." }
                body: JSON.stringify({
                    email: formData.email,
                    password: formData.password,
                }),
            });

            if (!res.ok) {
                // backend 401/422 vs dönerse
                const data = await res.json().catch(() => null);
                const message =
                    data?.detail || "Giriş başarısız. E-posta veya şifre hatalı olabilir.";
                setError(message);
                setIsLoading(false);
                return;
            }

            const data = await res.json();
            // Beklenen response: { access_token, token_type, user: {...} }

            if (!data.access_token) {
                setError("Sunucudan token alınamadı.");
                setIsLoading(false);
                return;
            }

            // ✅ Token'ı kaydet
            localStorage.setItem("admin_token", data.access_token);

            // İstersen user bilgisi de saklayabilirsin
            localStorage.setItem("admin_user", JSON.stringify(data.user));

            // Dashboard'a gönder
            router.push("/admin/dashboard");
        } catch (err) {
            console.error(err);
            setError("Sunucuya bağlanırken bir hata oluştu.");
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 relative overflow-hidden">
            {/* Arkaplan efektleri */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-blue-600/20 blur-[120px]"></div>
                <div className="absolute top-[40%] -right-[10%] w-[40%] h-[60%] rounded-full bg-indigo-600/20 blur-[100px]"></div>
            </div>

            <div className="w-full max-w-md p-8 relative z-10 animate-in fade-in zoom-in duration-500">
                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl overflow-hidden">
                    <div className="p-8">
                        {/* Logo ve Başlık */}
                        <div className="text-center mb-10">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 shadow-lg mb-4">
                                <span className="text-3xl font-bold text-white">H</span>
                            </div>
                            <h1 className="text-3xl font-bold text-white tracking-tight">
                                Heptalink ERP
                            </h1>
                            <p className="text-blue-200 mt-2 text-sm">Kurumsal Yönetim Paneli</p>
                        </div>

                        {/* Hata Mesajı */}
                        {error && (
                            <div className="mb-6 bg-red-500/20 border border-red-500/50 rounded-lg p-3 flex items-center gap-3 text-red-200 text-sm animate-in slide-in-from-top-2">
                                <AlertCircle size={18} />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleLogin} className="space-y-6">
                            {/* Email Input */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-blue-100 ml-1">
                                    E-posta Adresi
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Mail className="h-5 w-5 text-blue-300 group-focus-within:text-blue-400 transition-colors" />
                                    </div>
                                    <input
                                        type="email"
                                        required
                                        className="w-full bg-slate-800/50 border border-slate-600 text-white placeholder-slate-400 rounded-xl py-3.5 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="ornek@sirket.com"
                                        value={formData.email}
                                        onChange={(e) =>
                                            setFormData({ ...formData, email: e.target.value })
                                        }
                                    />
                                </div>
                            </div>

                            {/* Password Input */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-blue-100 ml-1">
                                    Şifre
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-blue-300 group-focus-within:text-blue-400 transition-colors" />
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        required
                                        className="w-full bg-slate-800/50 border border-slate-600 text-white placeholder-slate-400 rounded-xl py-3.5 pl-11 pr-12 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="••••••••"
                                        value={formData.password}
                                        onChange={(e) =>
                                            setFormData({ ...formData, password: e.target.value })
                                        }
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-white transition-colors"
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            {/* Beni hatırla vs... (seninki aynı kalsın) */}
                            {/* ... */}
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transform active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isLoading ? (
                                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                ) : (
                                    <>
                                        Giriş Yap <ArrowRight size={20} />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    {/* Footer vs… */}
                </div>
            </div>
        </div>
    );
}
