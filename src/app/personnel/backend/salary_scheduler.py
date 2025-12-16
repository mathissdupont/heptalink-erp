"""
Automatic Salary Payment Scheduler
Runs daily to check if any employee's salary payment is due
"""
import logging
import asyncio
from datetime import datetime, date
from typing import Optional
from concurrent.futures import ThreadPoolExecutor

logger = logging.getLogger(__name__)

# Thread pool for running sync functions
_executor = ThreadPoolExecutor(max_workers=1)


class SalaryScheduler:
    """Background task to check and process salary payments daily."""
    
    def __init__(self, check_func, interval: int = 3600):
        """
        Args:
            check_func: Function to check and process salary payments (sync)
            interval: Check interval in seconds (default: 1 hour = 3600)
        """
        self.check_func = check_func
        self.interval = interval
        self.task = None
        self.running = False
    
    async def start(self):
        """Start the scheduler."""
        if self.running:
            return
        
        self.running = True
        self.task = asyncio.create_task(self._check_loop())
        logger.info(f"✅ Salary scheduler started (interval: {self.interval}s)")
    
    async def stop(self):
        """Stop the scheduler."""
        if not self.running:
            return
        
        self.running = False
        if self.task:
            self.task.cancel()
            try:
                await self.task
            except asyncio.CancelledError:
                pass
        logger.info("✅ Salary scheduler stopped")
    
    async def _check_loop(self):
        """Main checking loop."""
        while self.running:
            try:
                # Run sync function in thread pool
                loop = asyncio.get_event_loop()
                result = await loop.run_in_executor(_executor, self.check_func)
                
                if result and isinstance(result, dict):
                    processed = result.get("processed", 0)
                    if processed > 0:
                        logger.info(f"💰 Processed {processed} salary payments")
            except Exception as e:
                logger.warning(f"⚠️ Salary check error: {e}")
            
            await asyncio.sleep(self.interval)


def process_due_salaries(db, module_manager) -> dict:
    """
    Check and process salary payments for employees whose payment day is today.
    
    Returns:
        dict: {"processed": count, "employees": [ids]}
    """
    try:
        today = date.today()
        current_day = today.day
        
        # Get all active employees whose payment day is today
        query = '''
            SELECT id, firstName, lastName, salary, salaryPaymentDay, lastPaymentDate
            FROM employees
            WHERE status = 'ACTIVE'
            AND salaryPaymentDay = ?
        '''
        
        cursor = db.connection.cursor()
        cursor.execute(query, (current_day,))
        employees = cursor.fetchall()
        
        processed = 0
        employee_ids = []
        
        for emp in employees:
            emp_dict = dict(emp)
            emp_id = emp_dict['id']
            last_payment = emp_dict.get('lastPaymentDate')
            
            # Check if payment already processed this month
            if last_payment:
                last_date = datetime.strptime(last_payment, '%Y-%m-%d').date()
                # If already paid this month, skip
                if last_date.year == today.year and last_date.month == today.month:
                    continue
            
            # Process payment
            salary = emp_dict['salary']
            name = f"{emp_dict['firstName']} {emp_dict['lastName']}"
            
            # Publish event to accounting
            try:
                # Get module IDs
                personnel_module = module_manager.get_module_by_name("personnel")
                accounting_module = module_manager.get_module_by_name("accounting")
                
                if personnel_module and accounting_module:
                    module_manager.publish_event(
                        source_module_id=personnel_module["id"],
                        event_type="personnel.salary_paid",
                        event_data={
                            "employeeId": emp_id,
                            "employeeName": name,
                            "amount": float(salary),
                            "currency": "TRY",
                            "paymentDate": today.isoformat(),
                            "period": f"{today.year}-{today.month:02d}",
                        },
                        target_module_id=accounting_module["id"],
                    )
                    
                    # Update lastPaymentDate
                    cursor.execute(
                        'UPDATE employees SET lastPaymentDate = ? WHERE id = ?',
                        (today.isoformat(), emp_id)
                    )
                    db.connection.commit()
                    
                    processed += 1
                    employee_ids.append(emp_id)
                    logger.info(f"💰 Salary payment processed: {name} - {salary} TRY")
                
            except Exception as e:
                logger.error(f"❌ Failed to process salary for employee {emp_id}: {e}")
        
        return {"processed": processed, "employees": employee_ids}
        
    except Exception as e:
        logger.error(f"❌ Salary processing error: {e}")
        return {"processed": 0, "error": str(e)}


# Global instance
_salary_scheduler: Optional[SalaryScheduler] = None


def get_salary_scheduler() -> Optional[SalaryScheduler]:
    """Get the global salary scheduler instance."""
    return _salary_scheduler


def setup_salary_scheduler(app, db, module_manager, interval: int = 3600):
    """
    Setup salary scheduler with FastAPI lifecycle events.
    
    Args:
        app: FastAPI app instance
        db: PersonnelDB instance
        module_manager: Module manager for event publishing
        interval: Check interval in seconds (default: 1 hour)
    """
    global _salary_scheduler
    
    def check_func():
        return process_due_salaries(db, module_manager)
    
    _salary_scheduler = SalaryScheduler(check_func, interval)
    
    @app.on_event("startup")
    async def startup():
        await _salary_scheduler.start()
    
    @app.on_event("shutdown")
    async def shutdown():
        await _salary_scheduler.stop()
    
    logger.info("✅ Salary scheduler configured")
