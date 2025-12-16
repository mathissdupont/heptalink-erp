"""
Standalone Salary Scheduler Service
Run this as a separate process to check salary payments daily
"""
import sys
import time
import logging
from pathlib import Path
from datetime import date

# Add project root to path
ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT))

from backend.core.module_manager import get_module_manager
from src.app.personnel.backend.database import get_personnel_db
from src.app.personnel.backend.salary_scheduler import process_due_salaries

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def main():
    """Main scheduler loop - checks every hour"""
    logger.info("💰 Salary Scheduler Service starting...")
    
    # Initialize
    db = get_personnel_db()
    module_manager = get_module_manager()
    
    logger.info("✅ Salary Scheduler Service initialized")
    logger.info("📅 Checking for due salary payments every hour...")
    
    last_check_day = None
    
    try:
        while True:
            try:
                today = date.today()
                
                # Only process once per day (at the first check after midnight)
                if last_check_day != today.day:
                    logger.info(f"🔍 Checking salary payments for {today.isoformat()}...")
                    
                    result = process_due_salaries(db, module_manager)
                    processed = result.get("processed", 0)
                    
                    if processed > 0:
                        logger.info(f"✅ Processed {processed} salary payments")
                    else:
                        logger.info(f"ℹ️ No salary payments due today")
                    
                    last_check_day = today.day
                
                # Sleep 1 hour
                time.sleep(3600)
                
            except KeyboardInterrupt:
                raise
            except Exception as e:
                logger.error(f"❌ Error in scheduler loop: {e}")
                time.sleep(60)  # Wait 1 minute on error
    
    except KeyboardInterrupt:
        logger.info("⏹️ Salary Scheduler Service stopping...")


if __name__ == "__main__":
    main()
