// src/app/sales/api-client.ts

const API_BASE =
  process.env.NEXT_PUBLIC_SALES_API_URL ?? "http://127.0.0.1:5003";

export type SaleStatus = "Tamamlandı" | "İade Edildi" | "İptal";

export type Sale = {
  id: number;
  sale_code: string;
  date_time: string;
  cashier: string;
  total_amount: number;
  payment_method: string;
  status: SaleStatus;
};

export type SaleItemPayload = {
  product_id: number;
  quantity: number;
  unit_price: number;
};

export type CreateSaleRequest = {
  items: SaleItemPayload[];
  payment_method: string;
  discount_amount: number;
  cashier: string;
};

export type CreateSaleResponse = {
  sale_id: number;
  sale_code: string;
  total_amount: number;
};

export type SaleItemDetail = {
  product_id: number;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export type SaleDetail = {
  id: number;
  sale_code: string;
  date_time: string;
  cashier: string;
  total_amount: number;
  payment_method: string;
  status: SaleStatus;
  items: SaleItemDetail[];
};
export type InvoiceStatus = "Taslak" | "Kesildi" | "İptal";

export type Invoice = {
  id: number;
  invoice_code: string;     // Fatura No
  sale_id: number;          // Hangi satıştan
  sale_code: string;        // S000123 gibi
  date_time: string;
  customer: string;
  amount: number;
  invoice_type: "Normal" | "E-Fatura";
  status: InvoiceStatus;
};

export type Product = {
  id: number;
  sku?: string;
  name?: string;
  price?: number;
};

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if ((data as any)?.detail) {
        msg += ` - ${JSON.stringify((data as any).detail)}`;
      }
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

// Envanter ürünlerini Sales backend üzerinden getir (proxy)
export async function listProducts(): Promise<Product[]> {
  const res = await fetch(`${API_BASE}/api/products`, { cache: "no-store" });
  return handleResponse<Product[]>(res);
}

// Satış listeleme (ham backend datası)
export async function listSales(): Promise<Sale[]> {
  const res = await fetch(`${API_BASE}/api/sales`, {
    cache: "no-store",
  });
  return handleResponse<Sale[]>(res);
}

// Satış detayı
export async function getSaleDetail(id: number): Promise<SaleDetail> {
  const res = await fetch(`${API_BASE}/api/sales/${id}`, {
    cache: "no-store",
  });
  return handleResponse<SaleDetail>(res);
}

// Yeni satış oluşturma
export async function createSale(
  payload: CreateSaleRequest
): Promise<CreateSaleResponse> {
  const res = await fetch(`${API_BASE}/api/sales`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse<CreateSaleResponse>(res);
}

/**
 * UI için normalize edilmiş satış listesi
 * RECORDS tabında kullandığımız yapı:
 * {
 *   id: string;           // "S000123" gibi - sale_code
 *   dateTime: string;     // date_time
 *   cashier: string;
 *   totalAmount: number;  // total_amount
 *   paymentMethod: string;// payment_method
 *   status: SaleStatus;
 * }
 */
// Satışı iade et (status = "İade Edildi")

export async function refundSale(id: number): Promise<SaleDetail> {
  const res = await fetch(`${API_BASE}/api/sales/${id}/refund`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  return handleResponse<SaleDetail>(res);
}

export async function getSales() {
  const backendSales = await listSales();

  return backendSales.map((s) => ({
    id: s.sale_code,                // UI'da "Satış No" olarak kullanılan id
    dateTime: s.date_time,
    cashier: s.cashier,
    totalAmount: s.total_amount,
    paymentMethod: s.payment_method,
    status: s.status,
  }));
}

export async function listInvoices(): Promise<Invoice[]> {
  const res = await fetch(`${API_BASE}/api/invoices`);
  if (!res.ok) throw new Error("Faturalar yüklenemedi");
  return res.json();
}
