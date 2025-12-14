# Heptalink Event Contracts

Bu dosya modüller arası publish/consume yapılacak çekirdek event tiplerini listeler. Payloadlar JSON nesnesidir.

## sales → accounting
- **sales.invoice_created**
  - `invoiceId: string`
  - `customerId: string`
  - `total: number`
  - `currency: string`
  - `issuedAt: string` (ISO)
  - `lines: [{ sku: string, qty: number, unitPrice: number, projectId?: string }]`
- **sales.invoice_refunded**
  - `saleId: number`
  - `saleCode: string`
  - `total: number` (negative for refund)
  - `currency: string`
  - `refundedAt: string` (ISO)
- **sales.invoice_paid**
  - `invoiceId: string`
  - `paymentId: string`
  - `amount: number`
  - `method: string`
  - `paidAt: string` (ISO)

## procurement → accounting / inventory / quality
- **procurement.po_received**
  - `poId: string`
  - `supplierId: string`
  - `receivedAt: string` (ISO)
  - `lines: [{ sku: string, qty: number, unitCost: number }]`
- **procurement.invoice_created**
  - `apInvoiceId: string`
  - `supplierId: string`
  - `total: number`
  - `currency: string`
  - `lines: [{ sku?: string, qty?: number, unitCost?: number }]`

## inventory → accounting
- **inventory.stock_adjusted**
  - `sku: string`
  - `deltaQty: number`
  - `reason: string` (sale|receipt|scrap|rework|maintenance|manual_adjustment)
  - `docType: string`
  - `docId: string`
  - `unitCost?: number` (valuation for accounting; defaults 0)

## personnel → accounting / projects
- **personnel.payroll_posted**
  - `payrollId: string`
  - `period: string` (YYYY-MM)
  - `employees: [{ id: string, net: number, gross: number, employerCost: number }]`
  - `postedAt: string` (ISO)

## projects → accounting
- **projects.cost_recorded**
  - `projectId: string`
  - `source: string` (procurement|personnel|inventory|maintenance)
  - `refId: string`
  - `amount: number`
  - `currency: string`
  - `category: string`

## maintenance → inventory / accounting
- **maintenance.workorder_closed**
  - `woId: string`
  - `assets: string[]`
  - `parts: [{ sku: string, qty: number, unitCost?: number }]`
  - `laborMinutes: number`
  - `totalCost?: number`

## quality → inventory / accounting
- **quality.nonconformance**
  - `ncId: string`
  - `sku: string`
  - `qty: number`
  - `action: string` (scrap|rework)
  - `cost?: number`

## Notlar
- Eventler `ModuleIntegration.publish_event` ile PENDING olarak kaydedilir.
- Tüketen modüller `get_pending_events` ile okuyup `mark_event_processed` ile kapatmalı.
- `cross_module_refs` tablo su ile kaynak-hedef nesneler eşlenebilir.
