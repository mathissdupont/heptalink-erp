"use client";
import React, { useState } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { getDashboardPathByRole } from "@/lib/auth";


const API_URL = process.env.NEXT_PUBLIC_AUTH_API_URL || "http://localhost:5006";


export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo =
  searchParams.get("returnTo") ||
  searchParams.get("next") ||
  "/admin/dashboard";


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
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          setError("E-posta veya şifre hatalı.");
        } else if (res.status === 422) {
          setError("Lütfen geçerli bir e-posta ve şifre giriniz.");
        } else {
          setError("Giriş yapılırken bir hata oluştu. Lütfen tekrar deneyin.");
        }
        setIsLoading(false);
        return;
      }

      const data = await res.json();
      // Beklenen response: { access_token, token_type, user }
      if (!data.access_token) {
        setError("Sunucudan geçersiz yanıt alındı.");
        setIsLoading(false);
        return;
      }

      // Token ve kullanıcı bilgisini tarayıcıda sakla
      if (typeof window !== "undefined") {
        localStorage.setItem("token", data.access_token);        // 🔥 ASIL TOKEN
        localStorage.setItem("admin_token", data.access_token); // legacy destek
        localStorage.setItem("access_token", data.access_token);// yedek

        localStorage.setItem("admin_user", JSON.stringify(data.user));
        const fallback = getDashboardPathByRole(data.user?.role);
        router.replace(returnTo || fallback);
      }

      // Başarılı giriş → admin dashboard'a git
      router.replace(returnTo);
    } catch (err) {
      console.error("Login error:", err);
      setError("Sunucuya bağlanırken bir hata oluştu.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 relative overflow-hidden">
      {/* Arkaplan Dekoratif Efektler */}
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
              <p className="text-blue-200 mt-2 text-sm">
                Kurumsal Yönetim Paneli
              </p>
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

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className="relative flex items-center">
                    <input type="checkbox" className="peer sr-only" />
                    <div className="w-5 h-5 border-2 border-slate-500 rounded bg-slate-800/50 peer-checked:bg-blue-500 peer-checked:border-blue-500 transition-all"></div>
                    <CheckCircle2 className="absolute w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 top-0.5 left-0.5 transition-opacity" />
                  </div>
                  <span className="text-slate-300 group-hover:text-white transition-colors">
                    Beni Hatırla
                  </span>
                </label>
                <a
                  href="#"
                  className="text-blue-400 hover:text-blue-300 transition-colors font-medium"
                >
                  Şifremi Unuttum?
                </a>
              </div>

              {/* Submit Button */}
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

          {/* Footer */}
          <div className="bg-slate-900/50 p-4 text-center border-t border-white/10">
            <p className="text-slate-400 text-sm">
              Hesabınız yok mu?{" "}
              <a
                href="#"
                className="text-blue-400 hover:text-blue-300 font-medium transition-colors"
              >
                Yönetici ile iletişime geçin
              </a>
            </p>
          </div>
        </div>

        <p className="text-center text-slate-500 text-xs mt-6">
          &copy; 2025 Heptalink Heptapus Group Tüm hakları saklıdır.
        </p>
      </div>
    </div>
  );
}
