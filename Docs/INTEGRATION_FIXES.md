# Integration Fixes - December 14, 2025

## Issues Fixed

### 1. Frontend Connection Error
**Problem**: Frontend (Next.js) was trying to connect to port 8000 for inventory API instead of 5002.

**Solution**: Updated [`src/app/inventory/page.tsx`](src/app/inventory/page.tsx#L83) to use correct port:
```typescript
// Before: http://localhost:8000/inventory/products
// After:  http://localhost:5002/inventory/products
```

### 2. Automatic Event Processing for Payroll → Accounting
**Problem**: Payroll events were published but not automatically consumed by accounting module.

**Solution**: 
- Added automatic event consumer to [`src/app/accounting/backend/main.py`](src/app/accounting/backend/main.py)
- On startup, accounting now processes any pending events from the queue
- This ensures payroll transactions are automatically recorded as expenses

### 3. Automatic Event Processing for Sales → Accounting
**Problem**: Sales invoices were published but not automatically synced to accounting.

**Solution**: Added startup event trigger to all event-publishing modules:
- [`src/app/sales/backend/main.py`](src/app/sales/backend/main.py)
- [`src/app/inventory/backend/main.py`](src/app/inventory/backend/main.py)
- [`src/app/quality/backend/main.py`](src/app/quality/backend/main.py)
- [`src/app/maintenance/backend/main.py`](src/app/maintenance/backend/main.py)
- [`src/app/projects/backend/main.py`](src/app/projects/backend/main.py)
- [`src/app/procurement/backend/main.py`](src/app/procurement/backend/main.py)

Each module now calls accounting's `/events/consume` endpoint on startup to process any queued events.

## How Integration Works Now

1. **Event Publishing**: Modules publish events to central event queue:
   ```
   Personnel → publish → personnel.payroll_posted event
   Sales → publish → sales.invoice_created event
   Inventory → publish → inventory.stock_adjusted event
   ...and so on
   ```

2. **Event Consuming**: Accounting module automatically processes events:
   - On accounting startup: Consumes all pending events
   - When other modules start: They trigger accounting to consume new events
   - Each event is recorded as a transaction:
     - Payroll → Salary Expense
     - Sales → Sales Revenue
     - Stock Adjustments → COGS/Inventory Changes
     - etc.

3. **Flow Example - Payroll**:
   ```
   1. POST /api/payroll (Personnel) → personnel.payroll_posted published
   2. Event stored in central queue (backend/db/core.db)
   3. Sales/Inventory/etc. modules start and trigger accounting
   4. Accounting consumes event → Creates expense transaction
   5. Payroll now appears in Accounting module
   ```

## Testing the Integration

### Test Payroll → Accounting
```powershell
# 1. Start all backends
python backend/start_all.py

# 2. Post payroll
$headers = @{"Content-Type" = "application/json"}
$body = @{
    month = "2025-12"
    employees = @(
        @{
            employeeId = 1
            baseSalary = 50000
            bonuses = 5000
        }
    )
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:5000/api/payroll" -Method POST -Headers $headers -Body $body

# 3. Check Accounting (should now show payroll transaction)
Invoke-WebRequest -Uri "http://localhost:5001/api/transactions" | ConvertTo-Json
```

### Test Sales → Accounting
```powershell
# 1. Create a sale
$sale = @{
    customerName = "Test Customer"
    items = @(
        @{
            productId = 1
            quantity = 5
            unitPrice = 100
        }
    )
    totalAmount = 500
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:5003/api/sales" -Method POST -Headers @{"Content-Type" = "application/json"} -Body $sale

# 2. Check Accounting (should now show sales revenue)
Invoke-WebRequest -Uri "http://localhost:5001/api/transactions" | ConvertTo-Json
```

## Dependencies Added
- `requests`: HTTP library for triggering accounting event consumption

## Files Modified
1. `src/app/inventory/page.tsx` - Fixed port from 8000 to 5002
2. `src/app/accounting/backend/main.py` - Added startup event processor
3. All 6 event-publishing modules - Added startup triggers for accounting

## Next Steps
- Monitor accounting module for all transactions from other modules
- Add logging/dashboard for event processing status
- Consider adding webhook/queue system for real-time event processing
