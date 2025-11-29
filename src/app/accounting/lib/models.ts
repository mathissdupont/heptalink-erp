// src/app/accounting/lib/models.ts

export interface Account {
  id: number;
  code: string;
  name: string;
  type: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
  is_active: 0 | 1;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: number;
  invoice_no: string;
  customer_name: string;
  customer_tax_no: string | null;
  issue_date: string;
  due_date: string | null;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  status: "DRAFT" | "SENT" | "PAID" | "CANCELLED";
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  line_no: number;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Transaction {
  id: number;
  account_id: number;
  invoice_id: number | null;
  tx_date: string;
  description: string | null;
  amount: number;
  direction: "DEBIT" | "CREDIT";
  created_by_user: number | null;
  created_at: string;
  updated_at: string;
}


