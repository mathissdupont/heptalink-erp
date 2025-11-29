// src/app/accounting/lib/accountRepo.ts
import db from "@/app/accounting/lib/db";
import type { Account } from "@/app/accounting/lib/models";

// Tüm hesapları çek
export function getAllAccounts(): Account[] {
  const stmt = db.prepare("SELECT * FROM accounts ORDER BY code");
  return stmt.all() as Account[];
}
