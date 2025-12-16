"""
Inventory DB migration: Add is_sellable column to products table
"""
import sqlite3
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

DB_PATH = Path(__file__).parent / "db" / "heptalink_inventory.db"


def migrate():
    """Add is_sellable column to products table"""
    try:
        conn = sqlite3.connect(str(DB_PATH))
        cursor = conn.cursor()
        
        # Check if column already exists
        cursor.execute("PRAGMA table_info(products)")
        columns = [col[1] for col in cursor.fetchall()]
        
        if 'is_sellable' not in columns:
            cursor.execute('''
                ALTER TABLE products 
                ADD COLUMN is_sellable INTEGER DEFAULT 1
            ''')
            logger.info("✅ Added is_sellable column")
            print("✅ Added is_sellable column to products table")
        else:
            print("✅ is_sellable column already exists")
        
        conn.commit()
        conn.close()
        print("✅ Migration completed successfully")
        
    except Exception as e:
        logger.error(f"❌ Migration failed: {e}")
        print(f"❌ Migration failed: {e}")
        raise


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    migrate()
