// app/accounting/AccountingClient.tsx

"use client";
const API_URL =
  process.env.NEXT_PUBLIC_ACCOUNTING_API_URL ?? "/api/accounting";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Minus,
  X,
  PieChart,
  Calendar,
  CreditCard,
  Download,
  Filter,
  Edit,
  Trash2,
  AlertTriangle,
  FileText,
  Send,
  Eye,
  Printer,
} from "lucide-react";

type Transaction = {
  id: number;
  date: string;
  type: "Gelir" | "Gider";
  category: string;
  desc: string;
  method: string;
  amount: number;
};

type InvoiceItem = {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
};

type Invoice = {
  id: number;
  invoiceNo: string;
  date: string;
  dueDate: string;
  customerName: string;
  customerTax: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: "Ödendi" | "Beklemede" | "Gecikmiş";
  notes?: string;
};
/** Son işlemler tablosunu CSV olarak indirir */
function exportTransactionsToCSV(
  rows: Transaction[],
  filename = "muhasebe_islemleri.csv"
) {
  if (!rows || rows.length === 0) {
    alert("Dışa aktarılacak işlem bulunamadı.");
    return;
  }

  // CSV başlık satırı
  const header = ["Tarih", "Tip", "Kategori", "Açıklama", "Yöntem", "Tutar"];

  // Her satırı string'e çevir
  const bodyLines = rows.map((t) => [
    t.date,
    t.type,
    t.category,
    t.desc,
    t.method,
    t.amount.toString(),
  ]);

  const escapeCell = (value: unknown) =>
    `"${String(value).replace(/"/g, '""')}"`; // CSV için güvenli kaçış

  const csv =
    header.map(escapeCell).join(",") +
    "\n" +
    bodyLines.map((line) => line.map(escapeCell).join(",")).join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function AccountingClient() {
  const router = useRouter();
  const pathname = usePathname();

  const getToken = () =>
    (typeof window !== "undefined" &&
      (localStorage.getItem("token") || localStorage.getItem("admin_token"))) ||
    null;

  const authHeaders = (): Record<string, string> => {
    const t = getToken();
    return t ? { Authorization: `Bearer ${t}` } : {};
  };

  const redirectToLogin = () => {
    router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isInvoiceDetailModalOpen, setIsInvoiceDetailModalOpen] =
    useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [activeView, setActiveView] = useState<
    "table" | "categories" | "invoices"
  >("table");

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  type UiTxType = "Gelir" | "Gider";

// backend "Income"/"income"/"Expense"/"expense" -> UI "Gelir"/"Gider"
function toUiType(t: unknown): UiTxType {
  const s = String(t ?? "").toLowerCase();
  if (s === "income") return "Gelir";
  if (s === "expense") return "Gider";
  // backend zaten Türkçe gönderirse bozmadan geçir
  if (s === "gelir") return "Gelir";
  if (s === "gider") return "Gider";
  // bilinmeyen gelirse default
  return "Gider";
}

// UI "Gelir"/"Gider" -> backend "income"/"expense"
function toBackendType(t: UiTxType): "income" | "expense" {
  return t === "Gelir" ? "income" : "expense";
}

  const loadTransactions = async () => {
    try {
      const res = await fetch(`${API_URL}/transactions`, {
        method: "GET",
        cache: "no-store",
        headers: {
          ...authHeaders(),
        },
      });

      if (res.status === 401) {
        redirectToLogin();
        return;
      }
      if (!res.ok) throw new Error("GET /api/accounting/transactions failed");
      const data = await res.json();
      const normalized = Array.isArray(data)
        ? data.map((tx: Transaction) => ({ ...tx, type: toUiType(tx.type) }))
        : [];
      setTransactions(normalized);

    } catch (err) {
      console.error("İşlemler yüklenirken hata oluştu:", err);
      setTransactions([]);
    }
  };

  useEffect(() => {
    const t = getToken();
    if (!t) {
      redirectToLogin();
      return;
    }
    loadTransactions();
  }, []);


  const [formData, setFormData] = useState({
    type: "Gelir",
    category: "",
    desc: "",
    method: "Nakit",
    amount: "",
  });

  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [invoiceForm, setInvoiceForm] = useState({
    customerName: "",
    customerTax: "",
    dueDate: "",
    notes: "",
  });

  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([
    { description: "", quantity: 1, unitPrice: 0, total: 0 },
  ]);

  // Faturalari DB'den çeken helper
  const loadInvoices = async () => {
    try {
      const res = await fetch(`${API_URL}/invoices/`, {
        method: "GET",
        cache: "no-store",
        headers: {
          ...authHeaders(),
        },
      });

      if (res.status === 401) {
        redirectToLogin();
        return;
      }


      if (!res.ok) {
        console.error("GET /invoices failed:", res.status, await res.text());
        setInvoices([]);
        return;
      }

      const data: Invoice[] = await res.json();
      setInvoices(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Faturalar yüklenirken hata oluştu:", err);
      setInvoices([]);
    }
  };

  // Sayfa açılınca faturaları da getir
  useEffect(() => {
    const t = getToken();
    if (!t) return; // zaten üstte login'e attık, burada boş geç
    loadInvoices();
  }, []);


  // Modal açarken tipi belirle (Gelir mi Gider mi butona basıldı?)
  const openModal = (type: "Gelir" | "Gider") => {
    setFormData({
      ...formData,
      type: type,
      category: "",
      desc: "",
      amount: "",
    });
    setIsModalOpen(true);
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();

    const newTrans = {
      date: new Date().toISOString().split("T")[0],
      type: toBackendType(formData.type as UiTxType),
      category: formData.category,
      desc: formData.desc,
      method: formData.method,
      amount: Number(formData.amount),
    };

    try {
      const res = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },

        body: JSON.stringify(newTrans),
      });
      if (res.status === 401) {
        redirectToLogin();
        return;
      }

      if (!res.ok) {
        console.error(
          "İşlem eklenemedi, status:",
          res.status,
          await res.text()
        );
        return;
      }

      const created: Transaction = await res.json();

      setTransactions((prev) => [created, ...prev]);

      setIsModalOpen(false);
      setFormData({
        type: "Gelir",
        category: "",
        desc: "",
        method: "Nakit",
        amount: "",
      });
    } catch (err) {
      console.error("handleAddTransaction error:", err);
    }
  };

  // İşlem Düzenleme Modal Aç
  const handleEditTransaction = (trans: Transaction) => {
    setSelectedTransaction(trans);
    setFormData({
      type: trans.type,
      category: trans.category,
      desc: trans.desc,
      method: trans.method,
      amount: String(trans.amount),
    });
    setIsEditModalOpen(true);
  };

  // İşlem Düzenleme Kaydet
  // İşlem Düzenleme Kaydet  --> ARTIK BACKEND'E DE GİDİYOR
  const handleUpdateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTransaction) return;

    const payload = {
      // tarihi istersen değiştirme, mevcut tarihi koruyalım
      date: selectedTransaction.date,
      type: toBackendType(formData.type as UiTxType),
      category: formData.category,
      desc: formData.desc,
      method: formData.method,
      amount: Number(formData.amount),
    };

    try {
      const res = await fetch(
        `${API_URL}/transactions/${selectedTransaction.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        console.error("Güncelleme hatası:", res.status, await res.text());
        return;
      }

      const updated: Transaction = await res.json();
      setTransactions((prev) =>
        Array.isArray(prev)
          ? prev.map((t) => (t.id === updated.id ? updated : t))
          : [updated]
      );
      // Emin olmak için DB'den tekrar çekelim
      setIsEditModalOpen(false);
      setSelectedTransaction(null);
      setFormData({
        type: "Gelir",
        category: "",
        desc: "",
        method: "Nakit",
        amount: "",
      });
    } catch (err) {
      console.error("handleUpdateTransaction error:", err);
    }
  };

  // İşlem Silme Modal Aç
  const handleDeleteTransaction = (trans: Transaction) => {
    setSelectedTransaction(trans);
    setIsDeleteModalOpen(true);
  };

  // İşlem Silme Onayla
  const confirmDeleteTransaction = async () => {
    if (!selectedTransaction) return;

    try {
      const res = await fetch(`${API_URL}/transactions/${selectedTransaction.id}`, {
        method: "DELETE",
        headers: {
          ...authHeaders(),
        },
      });

      if (res.status === 401) {
        redirectToLogin();
        return;
      }


      if (!res.ok) {
        const text = await res.text();
        console.error("Silme hatası:", res.status, text);
        return;
      }

      // UI'dan da kaldır
      setTransactions((prev) =>
        prev.filter((t) => t.id !== selectedTransaction.id)
      );

      setIsDeleteModalOpen(false);
      setSelectedTransaction(null);
    } catch (err) {
      console.error("Silme isteği atılamadı:", err);
    }
  };

  // Fatura fonksiyonları
  const addInvoiceItem = () => {
    setInvoiceItems([
      ...invoiceItems,
      { description: "", quantity: 1, unitPrice: 0, total: 0 },
    ]);
  };

  const removeInvoiceItem = (index: number) => {
    if (invoiceItems.length > 1) {
      setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
    }
  };

  const updateInvoiceItem = (
    index: number,
    field: keyof InvoiceItem,
    value: unknown
  ) => {
    const updated = [...invoiceItems];
    updated[index] = { ...updated[index], [field]: value };
    if (field === "quantity" || field === "unitPrice") {
      updated[index].total = updated[index].quantity * updated[index].unitPrice;
    }
    setInvoiceItems(updated);
  };

  const calculateInvoiceTotals = () => {
    const subtotal = invoiceItems.reduce((sum, item) => sum + item.total, 0);
    const tax = subtotal * 0.18; // %18 KDV
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();

    const { subtotal, tax, total } = calculateInvoiceTotals();

    // Backend'e göndereceğimiz payload
    const payload = {
      customerName: invoiceForm.customerName,
      customerTax: invoiceForm.customerTax,
      dueDate: invoiceForm.dueDate,
      notes: invoiceForm.notes,
      items: invoiceItems.map((it) => ({
        description: it.description,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
      })),
      isSales: true, // Varsayılan olarak satış faturası
    };

    try {
      const res = await fetch(`${API_URL}/invoices/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },

        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        redirectToLogin();
        return;
      }


      if (!res.ok) {
        console.error(
          "Fatura oluşturulamadı, status:",
          res.status,
          await res.text()
        );
        return;
      }

      const created: Invoice = await res.json();
      // Yeni faturayı en üste ekle
      setInvoices((prev) => [created, ...(prev ?? [])]);

      // modal + form reset
      setIsInvoiceModalOpen(false);
      setInvoiceForm({
        customerName: "",
        customerTax: "",
        dueDate: "",
        notes: "",
      });
      setInvoiceItems([
        { description: "", quantity: 1, unitPrice: 0, total: 0 },
      ]);
    } catch (err) {
      console.error("handleCreateInvoice error:", err);
    }
  };

  const handleInvoiceStatusChange = async (
    id: number,
    status: "Ödendi" | "Beklemede" | "Gecikmiş"
  ) => {
    try {
      const res = await fetch(`${API_URL}/invoices/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        redirectToLogin();
        return;
      }
      if (!res.ok) {
        console.error(
          "Fatura status güncellenemedi:",
          res.status,
          await res.text()
        );
        return;
      }

      const updated: Invoice = await res.json();

      setInvoices((prev) =>
        Array.isArray(prev)
          ? prev.map((inv) => (inv.id === updated.id ? updated : inv))
          : [updated]
      );
    } catch (err) {
      console.error("handleInvoiceStatusChange error:", err);
    }
  };

  const openInvoiceDetail = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsInvoiceDetailModalOpen(true);
  };

  // --- FATURA YAZDIRMA ---
  const handlePrintInvoice = () => {
    if (typeof window === "undefined") return;
    if (!selectedInvoice) {
      alert("Yazdırılacak fatura bulunamadı.");
      return;
    }

    // Satırları HTML olarak hazırla
    const itemsRows = selectedInvoice.items
      .map(
        (item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${item.description}</td>
          <td style="text-align:center;">${item.quantity}</td>
          <td style="text-align:right;">₺${item.unitPrice.toLocaleString()}</td>
          <td style="text-align:right;">₺${item.total.toLocaleString()}</td>
        </tr>
      `
      )
      .join("");

    // Tam HTML sayfası
    const html = `
    <!doctype html>
    <html lang="tr">
      <head>
        <meta charset="utf-8" />
        <title>${selectedInvoice.invoiceNo}</title>
        <style>
          * {
            box-sizing: border-box;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          }
          body {
            margin: 0;
            padding: 32px;
            background: #f3f4f6;
          }
          .invoice-wrapper {
            max-width: 800px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            padding: 32px;
            box-shadow: 0 10px 30px rgba(15, 23, 42, 0.15);
          }
          .invoice-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 24px;
          }
          .invoice-title {
            font-size: 24px;
            font-weight: 700;
            margin: 0 0 4px 0;
          }
          .invoice-subtitle {
            font-size: 14px;
            color: #64748b;
            margin: 0;
          }
          .status-badge {
            padding: 6px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 600;
            background: #fee4a8;
            color: #92400e;
          }
          .section-title {
            font-size: 16px;
            font-weight: 600;
            margin: 24px 0 8px 0;
          }
          .customer-box {
            background: #f8fafc;
            border-radius: 12px;
            padding: 16px 20px;
          }
          .customer-name {
            font-size: 15px;
            font-weight: 600;
            margin: 0 0 4px 0;
          }
          .customer-tax {
            font-size: 13px;
            color: #6b7280;
            margin: 0;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
          }
          thead {
            background: #f9fafb;
          }
          th, td {
            padding: 10px 8px;
            font-size: 13px;
            border-bottom: 1px solid #e5e7eb;
          }
          th {
            text-align: left;
            font-weight: 600;
            color: #6b7280;
            font-size: 12px;
          }
          .totals {
            margin-top: 16px;
            max-width: 260px;
            margin-left: auto;
            font-size: 14px;
          }
          .totals-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 4px;
          }
          .totals-label {
            color: #6b7280;
          }
          .totals-value {
            font-weight: 600;
          }
          .totals-grand {
            border-top: 1px solid #e5e7eb;
            margin-top: 8px;
            padding-top: 8px;
            font-size: 16px;
          }
          .totals-grand .totals-label {
            font-weight: 600;
            color: #111827;
          }
          .totals-grand .totals-value {
            color: #4f46e5;
            font-size: 18px;
          }
          .note-box {
            margin-top: 16px;
            background: #fffbeb;
            border-radius: 10px;
            padding: 10px 12px;
            font-size: 13px;
            color: #78350f;
          }

          @page {
            margin: 16mm;
          }
        </style>
      </head>
      <body>
        <div class="invoice-wrapper">
          <div class="invoice-header">
            <div>
              <h1 class="invoice-title">${selectedInvoice.invoiceNo}</h1>
              <p class="invoice-subtitle">
                Fatura Tarihi: ${selectedInvoice.date} &nbsp; | &nbsp;
                Vade Tarihi: ${selectedInvoice.dueDate}
              </p>
              <p class="invoice-subtitle">
                Vergi No / TC: ${selectedInvoice.customerTax}
              </p>
            </div>
            <div class="status-badge">
              ${selectedInvoice.status}
            </div>
          </div>

          <div>
            <h2 class="section-title">Müşteri Bilgileri</h2>
            <div class="customer-box">
              <p class="customer-name">${selectedInvoice.customerName}</p>
            </div>
          </div>

          <div>
            <h2 class="section-title">Fatura Kalemleri</h2>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Açıklama</th>
                  <th style="text-align:center;">Miktar</th>
                  <th style="text-align:right;">Birim Fiyat</th>
                  <th style="text-align:right;">Toplam</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRows}
              </tbody>
            </table>
          </div>

          <div class="totals">
            <div class="totals-row">
              <span class="totals-label">Ara Toplam:</span>
              <span class="totals-value">₺${selectedInvoice.subtotal.toLocaleString()}</span>
            </div>
            <div class="totals-row">
              <span class="totals-label">KDV (%18):</span>
              <span class="totals-value">₺${selectedInvoice.tax.toLocaleString()}</span>
            </div>
            <div class="totals-row totals-grand">
              <span class="totals-label">Genel Toplam:</span>
              <span class="totals-value">₺${selectedInvoice.total.toLocaleString()}</span>
            </div>
          </div>

          ${
            selectedInvoice.notes
              ? `<div class="note-box"><strong>Not:</strong> ${selectedInvoice.notes}</div>`
              : ""
          }
        </div>
      </body>
    </html>
  `;

    const printWindow = window.open("", "_blank", "width=900,height=1000");
    if (!printWindow) {
      alert(
        "Tarayıcı yeni pencere açmayı engelledi (popup engelleyici olabilir)."
      );
      return;
    }

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  // --- E-POSTA İLE FATURA GÖNDERME ---
  const handleSendInvoiceEmail = () => {
    if (!selectedInvoice || typeof window === "undefined") return;

    const subject = encodeURIComponent(`Fatura ${selectedInvoice.invoiceNo}`);

    const bodyLines = [
      "Merhaba,",
      "",
      `Size ${selectedInvoice.invoiceNo} numaralı faturayı iletiyoruz.`,
      "",
      `Müşteri: ${selectedInvoice.customerName}`,
      `Vergi No / TC: ${selectedInvoice.customerTax}`,
      `Tutar: ₺${selectedInvoice.total.toLocaleString()}`,
      `Vade Tarihi: ${selectedInvoice.dueDate}`,
      "",
      "İyi çalışmalar.",
    ];

    const body = encodeURIComponent(bodyLines.join("\n"));

    // Varsayılan mail uygulamasını açar
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  // Canlı hesaplamalar
  // ======================
  // AYLIK TOPLAMLAR + YÜZDE DEĞİŞİM
  // ======================

  // "2025-12-03" gibi bir tarihi Date'e çevirmek için küçük yardımcı
  function parseDate(dateStr: string) {
    const [year, month, day] = dateStr.split("-").map(Number);
    // new Date(year, monthIndex, day)  -> monthIndex 0-11 arası olduğu için -1
    return new Date(year!, month! - 1, day!);
  }

  // Bugünün ayı / yılı
  const now = new Date();
  const currentMonth = now.getMonth(); // 0-11
  const currentYear = now.getFullYear();

  // Geçen ayın ay / yıl bilgisi
  const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const lastMonth = lastMonthDate.getMonth();
  const lastMonthYear = lastMonthDate.getFullYear();

  // Bu ay / geçen ay gelir-gider toplamları
  let incomeThisMonth = 0;
  let incomeLastMonth = 0;
  let expenseThisMonth = 0;
  let expenseLastMonth = 0;

  // Tüm işlemleri gez, ait olduğu aya göre toplamlara ekle
  transactions.forEach((t) => {
    // tarih boş gelirse güvenlik için atla
    if (!t.date) return;

    const d = parseDate(t.date);
    const m = d.getMonth();
    const y = d.getFullYear();

    if (y === currentYear && m === currentMonth) {
      // Bu ay
      if (t.type === "Gelir") {
        incomeThisMonth += Number(t.amount);
      } else {
        expenseThisMonth += Number(t.amount);
      }
    } else if (y === lastMonthYear && m === lastMonth) {
      // Geçen ay
      if (t.type === "Gelir") {
        incomeLastMonth += Number(t.amount);
      } else {
        expenseLastMonth += Number(t.amount);
      }
    }
  });

  // Kartlarda kullanılacak "toplam" değerler -> BU AY
  const totalIncome = incomeThisMonth;
  const totalExpense = expenseThisMonth;

  // Yüzde değişim hesaplama (geçen ay 0 ise "—" göstereceğiz)
  const incomeChangePercent =
    incomeLastMonth > 0
      ? ((incomeThisMonth - incomeLastMonth) / incomeLastMonth) * 100
      : null;

  const expenseChangePercent =
    expenseLastMonth > 0
      ? ((expenseThisMonth - expenseLastMonth) / expenseLastMonth) * 100
      : null;

  // Rozetlerde gösterilecek yazı
  const incomeChangeLabel =
    incomeChangePercent === null
      ? "—"
      : `${incomeChangePercent >= 0 ? "+" : ""}${incomeChangePercent.toFixed(
          1
        )}%`;

  const expenseChangeLabel =
    expenseChangePercent === null
      ? "—"
      : `${expenseChangePercent >= 0 ? "+" : ""}${expenseChangePercent.toFixed(
          1
        )}%`;

  // Kategori bazlı analiz
  const categoryBreakdown = transactions.reduce((acc, t) => {
    const typeKey = t.type;
    if (!acc[typeKey]) acc[typeKey] = {} as Record<string, number>;
    if (!acc[typeKey]![t.category]) acc[typeKey]![t.category] = 0;
    acc[typeKey]![t.category] += t.amount;
    return acc;
  }, {} as Partial<Record<Transaction["type"], Record<string, number>>>);

  return (
    <>
      {/* Summary Cards - Canlı verilerle */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden hover:shadow-md transition">
          <div className="absolute right-0 top-0 w-24 h-24 bg-green-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-green-600">
                <TrendingUp size={20} />
                <span className="text-sm font-bold uppercase tracking-wider">
                  Toplam Gelir
                </span>
              </div>
              <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full font-bold">
                {incomeChangeLabel}
              </span>
            </div>
            <p className="text-3xl font-bold text-gray-900">
              ₺{totalIncome.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">Bu ayki toplam gelir</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden hover:shadow-md transition">
          <div className="absolute right-0 top-0 w-24 h-24 bg-red-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-red-600">
                <TrendingDown size={20} />
                <span className="text-sm font-bold uppercase tracking-wider">
                  Toplam Gider
                </span>
              </div>
              <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full font-bold">
                {expenseChangeLabel}
              </span>
            </div>
            <p className="text-3xl font-bold text-gray-900">
              ₺{totalExpense.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">Bu ayki toplam gider</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-2xl shadow-lg text-white relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-blue-400">
                <Wallet size={20} />
                <span className="text-sm font-bold uppercase tracking-wider">
                  Net Kasa
                </span>
              </div>
              <Calendar size={18} className="text-white/60" />
            </div>
            <p className="text-3xl font-bold">
              ₺{(totalIncome - totalExpense).toLocaleString()}
            </p>
            <p className="text-xs text-white/70 mt-1">Mevcut net durum</p>
          </div>
        </div>
      </div>
      

      {/* Quick Actions & View Toggle */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex gap-3 flex-1">
          <button
            onClick={() => openModal("Gelir")}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-4 rounded-xl shadow-lg shadow-green-200 transition flex items-center justify-center gap-2 font-bold text-lg"
          >
            <Plus className="bg-green-500 rounded-full p-0.5" size={24} /> Gelir
            Ekle
          </button>
          <button
            onClick={() => openModal("Gider")}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-4 rounded-xl shadow-lg shadow-red-200 transition flex items-center justify-center gap-2 font-bold text-lg"
          >
            <Minus className="bg-red-500 rounded-full p-0.5" size={24} /> Gider
            Ekle
          </button>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveView("table")}
            className={`px-5 py-3 rounded-xl font-bold transition border ${
              activeView === "table"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
            }`}
          >
            Tablo
          </button>
          <button
            onClick={() => setActiveView("categories")}
            className={`px-5 py-3 rounded-xl font-bold transition border flex items-center gap-2 ${
              activeView === "categories"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
            }`}
          >
            <PieChart size={18} /> Kategoriler
          </button>
          <button
            onClick={() => setActiveView("invoices")}
            className={`px-5 py-3 rounded-xl font-bold transition border flex items-center gap-2 ${
              activeView === "invoices"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
            }`}
          >
            <FileText size={18} /> Faturalar
          </button>
        </div>
      </div>

      {/* Transaction Table / Category View */}
      {activeView === "table" ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Son İşlemler</h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Tüm gelir ve gider hareketleri
              </p>
            </div>
            <button className="p-2.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition"
            onClick={()=>exportTransactionsToCSV(transactions)}>
              <Download size={20} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Tarih
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Kategori
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Açıklama
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Yöntem
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">
                    Tutar
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">
                    Aksiyon
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {Array.isArray(transactions) &&
                  transactions
                    .filter((t): t is Transaction => !!t) // undefined/null olanları at
                    .map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                          {t.date}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                              t.type === "Gelir"
                                ? "bg-green-50 text-green-700 border-green-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            {t.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {t.desc}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-sm text-gray-500">
                            <CreditCard size={14} />
                            {t.method}
                          </div>
                        </td>
                        <td
                          className={`px-6 py-4 text-sm font-bold text-right ${
                            t.type === "Gelir"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {t.type === "Gelir" ? "+" : "-"}
                          {Number(t.amount).toLocaleString()} ₺
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditTransaction(t)}
                              className="p-1.5 border rounded-lg hover:bg-blue-50 text-gray-500 hover:text-blue-600 transition"
                              title="Düzenle"
                            >
                              <Plus size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteTransaction(t)}
                              className="p-1.5 border rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition"
                              title="Sil"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        // Kategori Bazlı Analiz Görünümü
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* Gelir Kategorileri */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b bg-green-50 border-green-100">
              <div className="flex items-center gap-2 text-green-700">
                <TrendingUp size={20} />
                <h3 className="font-bold text-lg">Gelir Kategorileri</h3>
              </div>
              <p className="text-sm text-green-600 mt-1">
                Toplam: ₺{totalIncome.toLocaleString()}
              </p>
            </div>
            <div className="p-6 space-y-4">
              {categoryBreakdown["Gelir"] &&
                Object.entries(categoryBreakdown["Gelir"]).map(
                  ([cat, amount]: [string, number]) => {
                    const percentage = ((amount / totalIncome) * 100).toFixed(
                      1
                    );
                    return (
                      <div key={cat}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-bold text-gray-700">
                            {cat}
                          </span>
                          <span className="text-sm font-bold text-green-600">
                            ₺{amount.toLocaleString()} ({percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500 rounded-full transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  }
                )}
            </div>
          </div>

          {/* Gider Kategorileri */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b bg-red-50 border-red-100">
              <div className="flex items-center gap-2 text-red-700">
                <TrendingDown size={20} />
                <h3 className="font-bold text-lg">Gider Kategorileri</h3>
              </div>
              <p className="text-sm text-red-600 mt-1">
                Toplam: ₺{totalExpense.toLocaleString()}
              </p>
            </div>
            <div className="p-6 space-y-4">
              {categoryBreakdown["Gider"] &&
                Object.entries(categoryBreakdown["Gider"]).map(
                  ([cat, amount]: [string, number]) => {
                    const percentage = ((amount / totalExpense) * 100).toFixed(
                      1
                    );
                    return (
                      <div key={cat}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-bold text-gray-700">
                            {cat}
                          </span>
                          <span className="text-sm font-bold text-red-600">
                            ₺{amount.toLocaleString()} ({percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-red-500 rounded-full transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  }
                )}
            </div>
          </div>
        </div>
      )}

      {/* --- FATURALAR GÖRÜNÜMÜ --- */}
      {activeView === "invoices" && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                Fatura Yönetimi
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Müşteri faturaları ve tahsilat takibi
              </p>
            </div>
            <button
              onClick={() => setIsInvoiceModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-200 transition flex items-center gap-2"
            >
              <Plus size={20} /> Yeni Fatura Oluştur
            </button>
          </div>

          <div className="grid gap-4">
            {invoices.map((invoice) => (
              <div
                key={invoice.id}
                className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md">
                        <FileText size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-gray-900">
                          {invoice.invoiceNo}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {invoice.customerName}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div>
                        <span className="text-xs text-gray-500">
                          Fatura Tarihi:
                        </span>
                        <p className="font-bold text-gray-900">
                          {invoice.date}
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">
                          Vade Tarihi:
                        </span>
                        <p className="font-bold text-gray-900">
                          {invoice.dueDate}
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">Vergi No:</span>
                        <p className="font-bold text-gray-900">
                          {invoice.customerTax}
                        </p>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 mb-3">
                      <div className="flex justify-between text-black">
                        <span className="text-gray-600">Ara Toplam:</span>
                        <span className="font-bold">
                          ₺{invoice.subtotal.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-black">
                        <span className="text-gray-600">KDV (%18):</span>
                        <span className="font-bold">
                          ₺{invoice.tax.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-base border-t pt-2 mt-2">
                        <span className="font-bold text-gray-800">Toplam:</span>
                        <span className="font-bold text-indigo-600 text-lg">
                          ₺{invoice.total.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {invoice.notes && (
                      <p className="text-xs text-gray-600 bg-yellow-50 p-2 rounded">
                        <strong>Not:</strong> {invoice.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 ml-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold text-center ${
                        invoice.status === "Ödendi"
                          ? "bg-green-100 text-green-700"
                          : invoice.status === "Gecikmiş"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {invoice.status}
                    </span>

                    {invoice.status !== "Ödendi" && (
                      <button
                        onClick={() =>
                          handleInvoiceStatusChange(invoice.id, "Ödendi")
                        }
                        className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition"
                      >
                        Ödendi İşaretle
                      </button>
                    )}

                    <button
                      onClick={() => openInvoiceDetail(invoice)}
                      className="p-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 transition"
                      title="Detay"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedInvoice(invoice);
                        setIsInvoiceDetailModalOpen(true);
                      }}
                      className="p-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition"
                      title="Yazdır"
                    >
                      <Printer size={16} />
                    </button>
                    <button
                      onClick={handleSendInvoiceEmail}
                      className="p-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 transition"
                      title="Gönder"
                    >
                      <Send size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- MODAL --- */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-6 py-4 border-b flex justify-between items-center rounded-t-2xl ${
                formData.type === "Gelir"
                  ? "bg-gradient-to-r from-green-50 to-green-100 border-green-200"
                  : "bg-gradient-to-r from-red-50 to-red-100 border-red-200"
              }`}
            >
              <div>
                <h3
                  className={`font-bold text-lg ${
                    formData.type === "Gelir"
                      ? "text-green-800"
                      : "text-red-800"
                  }`}
                >
                  {formData.type} Ekle
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">
                  Finansal kayıt oluştur
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-white/50 rounded-lg transition"
              >
                <X size={20} className="text-gray-600" />
              </button>
            </div>
            <form
              onSubmit={handleAddTransaction}
              className="p-6 space-y-4 max-h-[70vh] overflow-y-auto"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  İşlem Tipi
                </label>
                <div className="flex bg-gray-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: "Gelir" })}
                    className={`flex-1 py-1.5 rounded-md text-sm font-medium transition ${
                      formData.type === "Gelir"
                        ? "bg-white shadow text-green-700"
                        : "text-gray-500"
                    }`}
                  >
                    Gelir
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: "Gider" })}
                    className={`flex-1 py-1.5 rounded-md text-sm font-medium transition ${
                      formData.type === "Gider"
                        ? "bg-white shadow text-red-700"
                        : "text-gray-500"
                    }`}
                  >
                    Gider
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kategori
                </label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                >
                  <option value="">Seçiniz</option>
                  {formData.type === "Gelir" ? (
                    <>
                      <option value="Satış">Satış</option>
                      <option value="Hizmet">Hizmet</option>
                    </>
                  ) : (
                    <>
                      <option value="Personel">Personel (Maaş/Avans)</option>
                      <option value="Fatura">Fatura (Elektrik/Su)</option>
                      <option value="Tedarik">Tedarik</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Açıklama
                </label>
                <input
                  required
                  type="text"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.desc}
                  onChange={(e) =>
                    setFormData({ ...formData, desc: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tutar (₺)
                </label>
                <input
                  required
                  type="number"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
                />
              </div>
              <button
                type="submit"
                className={`w-full py-3 rounded-xl text-white font-bold shadow-lg mt-2 ${
                  formData.type === "Gelir"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                Kaydet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- İŞLEM DÜZENLEME MODALI --- */}
      {isEditModalOpen && selectedTransaction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-6 py-4 border-b flex justify-between items-center rounded-t-2xl ${
                formData.type === "Gelir"
                  ? "bg-gradient-to-r from-green-50 to-green-100 border-green-200"
                  : "bg-gradient-to-r from-red-50 to-red-100 border-red-200"
              }`}
            >
              <div>
                <h3
                  className={`font-bold text-lg ${
                    formData.type === "Gelir"
                      ? "text-green-800"
                      : "text-red-800"
                  }`}
                >
                  İşlem Düzenle
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">
                  #{selectedTransaction.id} - {selectedTransaction.date}
                </p>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-white/50 rounded-lg transition"
              >
                <X size={20} className="text-gray-600" />
              </button>
            </div>
            <form
              onSubmit={handleUpdateTransaction}
              className="p-6 space-y-4 max-h-[70vh] overflow-y-auto"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  İşlem Tipi
                </label>
                <div className="flex bg-gray-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: "Gelir" })}
                    className={`flex-1 py-1.5 rounded-md text-sm font-medium transition ${
                      formData.type === "Gelir"
                        ? "bg-white shadow text-green-700"
                        : "text-gray-500"
                    }`}
                  >
                    Gelir
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: "Gider" })}
                    className={`flex-1 py-1.5 rounded-md text-sm font-medium transition ${
                      formData.type === "Gider"
                        ? "bg-white shadow text-red-700"
                        : "text-gray-500"
                    }`}
                  >
                    Gider
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kategori
                </label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                >
                  <option value="">Seçiniz</option>
                  {formData.type === "Gelir" ? (
                    <>
                      <option value="Satış">Satış</option>
                      <option value="Hizmet">Hizmet</option>
                    </>
                  ) : (
                    <>
                      <option value="Personel">Personel (Maaş/Avans)</option>
                      <option value="Fatura">Fatura (Elektrik/Su)</option>
                      <option value="Tedarik">Tedarik</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Açıklama
                </label>
                <input
                  required
                  type="text"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.desc}
                  onChange={(e) =>
                    setFormData({ ...formData, desc: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ödeme Yöntemi
                </label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.method}
                  onChange={(e) =>
                    setFormData({ ...formData, method: e.target.value })
                  }
                >
                  <option value="Nakit">Nakit</option>
                  <option value="Kredi Kartı">Kredi Kartı</option>
                  <option value="Banka">Banka Transferi</option>
                  <option value="Havale">Havale</option>
                  <option value="Otomatik Ödeme">Otomatik Ödeme</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tutar (₺)
                </label>
                <input
                  required
                  type="number"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
                />
              </div>
              <button
                type="submit"
                className={`w-full py-3 rounded-xl text-white font-bold shadow-lg mt-2 ${
                  formData.type === "Gelir"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                Değişiklikleri Kaydet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- İŞLEM SİLME ONAY MODALI --- */}
      {isDeleteModalOpen && selectedTransaction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setIsDeleteModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-red-50 to-red-100">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-red-500 flex items-center justify-center text-white">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-red-800">
                    İşlem Silme Onayı
                  </h3>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Bu işlem geri alınamaz!
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="p-2 hover:bg-white/50 rounded-lg transition"
              >
                <X size={20} className="text-gray-600" />
              </button>
            </div>

            <div className="p-6">
              <div className="bg-gray-50 p-4 rounded-xl mb-6 border border-gray-200">
                <p className="text-sm text-gray-600 mb-2">
                  Silmek istediğiniz işlem:
                </p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-900">
                      {selectedTransaction.desc}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          selectedTransaction.type === "Gelir"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {selectedTransaction.category}
                      </span>
                      <span className="ml-2">{selectedTransaction.date}</span>
                    </p>
                  </div>
                  <p
                    className={`text-lg font-bold ${
                      selectedTransaction.type === "Gelir"
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {selectedTransaction.type === "Gelir" ? "+" : "-"}₺
                    {selectedTransaction.amount.toLocaleString()}
                  </p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-6">
                Bu finansal işlemi sistemden kalıcı olarak silmek istediğinizden
                emin misiniz?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-2.5 border border-gray-300 rounded-lg font-bold text-gray-700 hover:bg-gray-50 transition"
                >
                  İptal
                </button>
                <button
                  onClick={confirmDeleteTransaction}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition"
                >
                  Sil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- FATURA OLUŞTURMA MODALI --- */}
      {isInvoiceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setIsInvoiceModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-indigo-50 to-purple-50 ">
              <div>
                <h3 className="font-bold text-lg text-indigo-800">
                  Yeni Fatura Oluştur
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">
                  Müşteri bilgileri ve fatura kalemleri
                </p>
              </div>
              <button
                onClick={() => setIsInvoiceModalOpen(false)}
                className="p-2 hover:bg-white/50 rounded-lg transition"
              >
                <X size={20} className="text-gray-600" />
              </button>
            </div>

            <form
              onSubmit={handleCreateInvoice}
              className="p-6 printable-invoice"
            >
              {/* Müşteri Bilgileri */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-800 mb-3">
                  Müşteri Bilgileri
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Müşteri Adı
                    </label>
                    <input
                      required
                      type="text"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={invoiceForm.customerName}
                      onChange={(e) =>
                        setInvoiceForm({
                          ...invoiceForm,
                          customerName: e.target.value,
                        })
                      }
                      placeholder="Firma adı veya kişi adı"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Vergi No / TC Kimlik
                    </label>
                    <input
                      required
                      type="text"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={invoiceForm.customerTax}
                      onChange={(e) =>
                        setInvoiceForm({
                          ...invoiceForm,
                          customerTax: e.target.value,
                        })
                      }
                      placeholder="10 veya 11 haneli numara"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Vade Tarihi
                    </label>
                    <input
                      required
                      type="date"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={invoiceForm.dueDate}
                      onChange={(e) =>
                        setInvoiceForm({
                          ...invoiceForm,
                          dueDate: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notlar (Opsiyonel)
                    </label>
                    <input
                      type="text"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={invoiceForm.notes}
                      onChange={(e) =>
                        setInvoiceForm({
                          ...invoiceForm,
                          notes: e.target.value,
                        })
                      }
                      placeholder="Ödeme şartları vs."
                    />
                  </div>
                </div>
              </div>

              {/* Fatura Kalemleri */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-gray-800">Fatura Kalemleri</h4>
                  <button
                    type="button"
                    onClick={addInvoiceItem}
                    className="px-3 py-1.5 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-lg text-sm font-bold transition flex items-center gap-1"
                  >
                    <Plus size={16} /> Kalem Ekle
                  </button>
                </div>

                <div className="space-y-3">
                  {invoiceItems.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-12 gap-3 items-end p-3 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div className="col-span-5">
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Açıklama
                        </label>
                        <input
                          required
                          type="text"
                          className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={item.description}
                          onChange={(e) =>
                            updateInvoiceItem(
                              index,
                              "description",
                              e.target.value
                            )
                          }
                          placeholder="Ürün/Hizmet açıklaması"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Miktar
                        </label>
                        <input
                          required
                          type="number"
                          min="1"
                          className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={item.quantity}
                          onChange={(e) =>
                            updateInvoiceItem(
                              index,
                              "quantity",
                              Number(e.target.value)
                            )
                          }
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Birim Fiyat
                        </label>
                        <input
                          required
                          type="number"
                          min="0"
                          step="0.01"
                          className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateInvoiceItem(
                              index,
                              "unitPrice",
                              Number(e.target.value)
                            )
                          }
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Toplam
                        </label>
                        <div className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-gray-100 font-bold text-gray-900">
                          ₺{item.total.toLocaleString()}
                        </div>
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {invoiceItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeInvoiceItem(index)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Kaldır"
                          >
                            <X size={18} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fatura Özeti */}
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                <h4 className="font-bold text-indigo-900 mb-3">Fatura Özeti</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">Ara Toplam:</span>
                    <span className="font-bold text-gray-900">
                      ₺{calculateInvoiceTotals().subtotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">KDV (%18):</span>
                    <span className="font-bold text-gray-900">
                      ₺{calculateInvoiceTotals().tax.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-lg border-t border-indigo-300 pt-2 mt-2">
                    <span className="font-bold text-indigo-900">
                      Genel Toplam:
                    </span>
                    <span className="font-bold text-indigo-600">
                      ₺{calculateInvoiceTotals().total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl text-white font-bold shadow-lg mt-6 bg-indigo-600 hover:bg-indigo-700 transition"
              >
                Faturayı Oluştur
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- FATURA DETAY MODALI --- */}
      {isInvoiceDetailModalOpen && selectedInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 invoice-overlay"
          onClick={() => setIsInvoiceDetailModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}

            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-indigo-50 to-purple-50 print-hide-header">
              <div>
                <h3 className="font-bold text-lg text-indigo-800">
                  Fatura Detayı
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">
                  {selectedInvoice.invoiceNo}
                </p>
              </div>
              <button
                onClick={() => setIsInvoiceDetailModalOpen(false)}
                className="p-2 hover:bg-white/50 rounded-lg transition "
              >
                <X size={20} className="text-gray-600" />
              </button>
            </div>

            <div
              className="p-6 max-h-[75vh] overflow-y-auto"
              id="invoice-print-area"
            >
              {/* Fatura Başlığı */}
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 rounded-xl mb-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">
                      {selectedInvoice.invoiceNo}
                    </h2>
                    <p className="text-indigo-100">
                      Fatura Tarihi: {selectedInvoice.date}
                    </p>
                    <p className="text-indigo-100">
                      Vade Tarihi: {selectedInvoice.dueDate}
                    </p>
                  </div>
                  <span
                    className={`px-4 py-2 rounded-full text-sm font-bold ${
                      selectedInvoice.status === "Ödendi"
                        ? "bg-green-500 text-white"
                        : selectedInvoice.status === "Gecikmiş"
                        ? "bg-red-500 text-white"
                        : "bg-yellow-500 text-white"
                    }`}
                  >
                    {selectedInvoice.status}
                  </span>
                </div>
              </div>

              {/* Müşteri Bilgileri */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-bold text-gray-800 mb-2">
                  Müşteri Bilgileri
                </h4>
                <p className="text-gray-900 font-bold">
                  {selectedInvoice.customerName}
                </p>
                <p className="text-sm text-gray-600">
                  Vergi No: {selectedInvoice.customerTax}
                </p>
              </div>

              {/* Fatura Kalemleri */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-800 mb-3">
                  Fatura Kalemleri
                </h4>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-bold text-gray-600">
                          Açıklama
                        </th>
                        <th className="px-4 py-2 text-center text-xs font-bold text-gray-600">
                          Miktar
                        </th>
                        <th className="px-4 py-2 text-right text-xs font-bold text-gray-600">
                          Birim Fiyat
                        </th>
                        <th className="px-4 py-2 text-right text-xs font-bold text-gray-600">
                          Toplam
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {selectedInvoice.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {item.description}
                          </td>
                          <td className="px-4 py-3 text-sm text-center text-gray-900">
                            {item.quantity}
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-gray-900">
                            ₺{item.unitPrice.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-bold text-gray-900">
                            ₺{item.total.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Toplam */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-black">
                    <span className="text-gray-600">Ara Toplam:</span>
                    <span className="font-bold">
                      ₺{selectedInvoice.subtotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-black">
                    <span className="text-gray-600">KDV (%18):</span>
                    <span className="font-bold">
                      ₺{selectedInvoice.tax.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-lg border-t pt-2 mt-2">
                    <span className="font-bold text-gray-800">
                      Genel Toplam:
                    </span>
                    <span className="font-bold text-indigo-600 text-xl">
                      ₺{selectedInvoice.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notlar */}
              {selectedInvoice.notes && (
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-gray-700">
                    <strong>Not:</strong> {selectedInvoice.notes}
                  </p>
                </div>
              )}
              {/*Butonlar printte gizlenecek*/}
              <div className="flex gap-3 mt-6 no-print">
                <button
                  onClick={handlePrintInvoice}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition flex items-center justify-center gap-2"
                >
                  <Printer size={18} /> Yazdır
                </button>
                <button
                  onClick={handleSendInvoiceEmail}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition flex items-center justify-center gap-2"
                >
                  <Send size={18} /> E-posta Gönder
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
