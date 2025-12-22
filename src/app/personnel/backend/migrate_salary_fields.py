"""Personnel DB migration: Add salary payment fields"""
import os
import sqlite3
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

def _is_running_in_docker() -> bool:
    return Path("/.dockerenv").exists() or os.getenv("RUNNING_IN_DOCKER") == "1"


_default_db_path = "/app/data/personnel.db" if _is_running_in_docker() else str(Path(__file__).parent / "db" / "personnel.db")
DB_PATH = Path(os.getenv("PERSONNEL_DB_PATH", _default_db_path))


def migrate():
    """Add salaryPaymentDay and lastPaymentDate columns to employees table"""
    try:
        conn = sqlite3.connect(str(DB_PATH))
        cursor = conn.cursor()
        
        # Check if columns already exist
        cursor.execute("PRAGMA table_info(employees)")
        columns = [col[1] for col in cursor.fetchall()]
        
        if 'salaryPaymentDay' not in columns:
            cursor.execute('''
                ALTER TABLE employees 
                ADD COLUMN salaryPaymentDay INTEGER DEFAULT 1
            ''')
            logger.info("✅ Added salaryPaymentDay column")
        
        if 'lastPaymentDate' not in columns:
            cursor.execute('''
                ALTER TABLE employees 
                ADD COLUMN lastPaymentDate TEXT
            ''')
            logger.info("✅ Added lastPaymentDate column")
        
        conn.commit()
        conn.close()
        print("✅ Migration completed successfully")
        
    except Exception as e:
        logger.error(f"❌ Migration failed: {e}")
        raise


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    migrate()
