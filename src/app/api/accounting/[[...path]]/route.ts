import { NextRequest } from "next/server";
import { proxyToService } from "../../_lib/proxy";

const ACCOUNTING_BASE =
  process.env.ACCOUNTING_SERVICE_URL ?? "http://127.0.0.1:5001";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const resolved = await params;
  return proxyToService(request, resolved.path, {
    baseUrl: ACCOUNTING_BASE,
  });
}

export const POST = GET;
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
