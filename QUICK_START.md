# Heptalink ERP System - Quick Start Guide

## Admin Credentials
- **Email:** `admin@heptalink.com`
- **Password:** `admin123`

## Starting the System

### 1. Start Backend Services
```bash
python backend/start_all.py
```
This starts all 9 microservices:
- Flask (5000) - Personnel & Core
- Accounting (5001)
- Inventory (5002)
- Sales (5003)
- Quality (5004)
- Maintenance (5005)
- Auth/Admin (5006)
- Procurement (5007)
- Projects (5008)

### 2. Start Frontend
```bash
npm run dev
```
Frontend runs on `http://localhost:3000`

## API Endpoints

### Authentication (Port 5006)
- **Login:** `POST /api/auth/login`
  ```json
  {
    "email": "admin@heptalink.com",
    "password": "admin123"
  }
  ```
- **Get Current User:** `GET /api/auth/me` (requires Bearer token)

### Personnel/Payroll (Port 5000)
- **Get Employees:** `GET /api/personnel/employees`
- **Create Payroll:** `POST /api/personnel/payroll`
- **List Shifts:** `GET /api/personnel/presets?activeOnly=true`

### Accounting (Port 5001)
- **Get Transactions:** `GET /transactions/`
- **Get Invoices:** `GET /invoices/`
- **Consume Events (manual trigger):** `POST /events/consume`

### Sales (Port 5003)
- **Create Sale:** `POST /api/sales`
  ```json
  {
    "cashier": "Cashier Name",
    "payment_method": "Nakit",
    "discount_amount": 0,
    "items": [
      {
        "product_id": 1,
        "quantity": 2,
        "unit_price": 100.00
      }
    ]
  }
  ```
- **List Invoices:** `GET /api/invoices`
- **Download Invoice:** `GET /api/sales/{sale_id}/invoice`

### Inventory (Port 5002)
- **Get Products:** `GET /inventory/products`

## Event Integration

### How Events Work

1. **Publishing:** When modules create records (e.g., payroll, sales), they publish events to the central event queue
2. **Consumption:** Accounting module consumes events and creates transactions

### Event Types
- `personnel.payroll_posted` → Creates Payroll Expense transaction
- `sales.invoice_created` → Creates Income transaction
- `inventory.stock_adjusted` → Creates Inventory Expense/Income
- `procurement.po_received` → Creates Procurement Expense
- `maintenance.workorder_closed` → Creates Maintenance Expense
- `quality.nonconformance` → Creates Quality Expense
- `projects.cost_recorded` → Creates Project Expense

### Manual Event Consumption

**Important:** Events don't auto-process. You need to manually trigger consumption.

```bash
curl -X POST http://localhost:5001/events/consume
```

**Example Flow:**
1. Create payroll entry via Personnel API
2. Trigger event consumption: `POST http://localhost:5001/events/consume`
3. Check Accounting → Transactions to see the payroll expense

## Testing Workflow

### Test Payroll → Accounting Integration

1. **Create Employee**
   ```bash
   curl -X POST http://localhost:5000/api/personnel/employees \
     -H "Content-Type: application/json" \
     -d '{
       "full_name": "John Doe",
       "email": "john@company.com",
       "position": "Engineer",
       "department": "Engineering",
       "salary": 5000.00,
       "hire_date": "2025-01-01"
     }'
   ```

2. **Create Payroll**
   ```bash
   curl -X POST http://localhost:5000/api/personnel/payroll \
     -H "Content-Type: application/json" \
     -d '{
       "employee_id": 1,
       "period": "2025-12",
       "salary": 5000.00,
       "tax": 500.00,
       "deductions": 200.00,
       "net": 4300.00
     }'
   ```

3. **Trigger Accounting Event Consumption**
   ```bash
   curl -X POST http://localhost:5001/events/consume
   ```

4. **Verify in Accounting**
   ```bash
   curl http://localhost:5001/transactions/
   ```
   You should see a "Payroll" expense transaction

### Test Sales → Accounting Integration

1. **Create Sale**
   ```bash
   curl -X POST http://localhost:5003/api/sales \
     -H "Content-Type: application/json" \
     -d '{
       "cashier": "Cashier 1",
       "payment_method": "Nakit",
       "discount_amount": 0,
       "items": [
         {
           "product_id": 1,
           "quantity": 5,
           "unit_price": 100.00
         }
       ]
     }'
   ```

2. **Trigger Event Consumption**
   ```bash
   curl -X POST http://localhost:5001/events/consume
   ```

3. **Verify in Accounting**
   ```bash
   curl http://localhost:5001/transactions/
   ```
   You should see an "Income" transaction

## Database Locations

- **Core System:** `backend/db/core.db`
- **Personnel:** `src/app/personnel/backend/db/personnel.db`
- **Accounting:** `src/app/accounting/backend/accounting.db`
- **Sales:** `src/app/sales/backend/sales.db`
- **Admin/Auth:** `admin-api/data/admin.db`
- **Other modules:** Individual DB files in their backend directories

## Port Reference

| Service | Port | Purpose |
|---------|------|---------|
| Flask | 5000 | Personnel, Core System |
| Accounting | 5001 | Financial Transactions |
| Inventory | 5002 | Stock Management |
| Sales | 5003 | POS/Invoice Management |
| Quality | 5004 | Quality Control |
| Maintenance | 5005 | Equipment Maintenance |
| Auth/Admin | 5006 | Authentication, Admin Panel |
| Procurement | 5007 | Purchase Orders |
| Projects | 5008 | Project Management |
| Frontend | 3000 | Next.js Web UI |

## Troubleshooting

### Admin Can't Login
1. Ensure Auth API (port 5006) is running
2. Check admin user exists: `sqlite3 admin-api/data/admin.db "SELECT email FROM users"`
3. If user missing, run: `python create_admin.py`

### Payroll Not Appearing in Accounting
1. Create payroll entry in Personnel
2. **Manually trigger** event consumption: `POST http://localhost:5001/events/consume`
3. Check response for processed events

### Sales Invoice Not Creating
1. Ensure Sales backend (5003) is running
2. Create sale with valid product_id and quantity > 0
3. Manually trigger accounting consumption if needed

### Module Not Responding
1. Check if port is listening: `netstat -an | grep LISTENING`
2. Restart all backends: `python backend/start_all.py`
3. Check logs for error messages

## Known Limitations

1. **Event Processing:** Events require manual `/events/consume` trigger (no auto-processing)
2. **SQLite Concurrency:** Using SQLite for development; switch to PostgreSQL for production
3. **No Real-Time Updates:** Frontend requires manual refresh to see new data
4. **Authentication:** JWT tokens valid for 24 hours (configurable in auth service)

## Next Steps

1. **Auto Event Processing:** Implement background task or scheduled job for `POST /events/consume`
2. **WebSocket Updates:** Add real-time notifications for module updates
3. **Production Database:** Migrate from SQLite to PostgreSQL
4. **Role-Based Access:** Implement granular permissions by user role
5. **Audit Logging:** Track all data modifications for compliance
