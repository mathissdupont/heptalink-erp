export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { listProducts } from "@/app/inventory/backend/service";

export async function GET() {
  try {
    const data = listProducts();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("Inventory Products Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
