// DISABLED: Proxy route removed. Frontend must call backend directly as per Strategy B.
export async function GET() {
  return new Response(
    JSON.stringify({ error: "/api/inventory proxy is disabled. Call backend directly." }),
    { status: 410, headers: { "Content-Type": "application/json" } }
  );
}
