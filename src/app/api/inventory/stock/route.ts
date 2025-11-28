import { NextResponse } from "next/server";
import { stockReport } from "@/app/inventory/backend/service";

export async function GET() {
  const data = stockReport();
  return NextResponse.json(data);
}
