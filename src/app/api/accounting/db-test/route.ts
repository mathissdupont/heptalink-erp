import { NextResponse } from "next/server";
import db from "@/app/accounting/lib/db";

export function GET() {
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table'")
    .all();

  const accounts = db.prepare("SELECT * FROM accounts").all();

  return NextResponse.json({ tables, accounts });
}
