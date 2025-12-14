# Module Data Ownership & Integration Contracts

## Ownership
- **Inventory**: Products & stock levels. Authoritative at `/api/inventory/*`.
- **Sales/POS**: Sales orders & invoices. Reads products from Inventory; does **not** own a products table.
- **Personnel**: Employees and payroll fields (including salary).
- **Accounting**: Transactions & ledger, invoices for finance.

## Stable API Paths (via Next.js proxy)
- Inventory: `/api/inventory/products`, `/api/inventory/products/{id}/quantity`
- Sales: `/api/sales/...` (uses Inventory products through proxy)
- Accounting: `/api/accounting/...`
- Personnel: `/api/personnel/...`
- Auth: `/api/auth/...`

## Cross-Module Rules
- Each module keeps its own database; no module reads/writes another module’s DB file directly.
- Cross-module access goes through HTTP APIs (via the Next.js `/api/*` proxy) or existing lightweight event hooks.

## Contracts Implemented
- **Sales → Inventory**: Sales service fetches products from Inventory using `INVENTORY_SERVICE_URL` (default `http://127.0.0.1:3000/api/inventory`). If unavailable, Sales returns HTTP 502 with `Inventory service unavailable`.
- **Personnel → Accounting (Payroll Import)**:
  - Endpoint: `POST /api/accounting/import/payroll?month=YYYY-MM`
  - Behavior: Fetches employees from Personnel API and creates expense transactions per employee salary.
  - Idempotency: Re-importing the same month will skip transactions already created (matched by description `Payroll <month> - <full name>`).
