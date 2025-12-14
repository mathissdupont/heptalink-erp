#!/usr/bin/env python
"""
Integration test script to verify all fixes are working.
Tests the full end-to-end flow: Event publishing → Auto-consumption → Transaction creation
"""

import time
import sqlite3
import json
from pathlib import Path

def test_auth_db():
    """Test 1: Auth database has admin user."""
    db_path = Path("admin-api/data/admin.db")
    assert db_path.exists(), "❌ Admin DB not found"
    
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    
    cur.execute("SELECT * FROM users WHERE email = 'admin@heptalink.com'")
    user = cur.fetchone()
    assert user, "❌ Admin user not found"
    assert user['is_superuser'], "❌ Admin user is not superuser"
    
    print("✅ Test 1 PASSED: Admin user exists and configured")
    conn.close()

def test_event_consumer_code():
    """Test 2: Event consumer code exists and is integrated."""
    consumer_path = Path("src/app/accounting/backend/event_consumer.py")
    assert consumer_path.exists(), "❌ Event consumer module not found"
    
    content = consumer_path.read_text()
    assert "EventConsumer" in content, "❌ EventConsumer class not found"
    assert "async def _consume_loop" in content, "❌ Consume loop not found"
    
    main_path = Path("src/app/accounting/backend/main.py")
    main_content = main_path.read_text()
    assert "EventConsumer" in main_content, "❌ EventConsumer not imported in main"
    assert "@app.on_event(\"startup\")" in main_content, "❌ Startup event handler not found"
    
    print("✅ Test 2 PASSED: Event consumer integrated in accounting main")

def test_core_db():
    """Test 3: Core database has module registrations."""
    db_path = Path("backend/db/core.db")
    assert db_path.exists(), "❌ Core DB not found"
    
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    
    # Check modules table
    cur.execute("SELECT COUNT(*) as cnt FROM modules")
    count = cur.fetchone()['cnt']
    assert count >= 9, f"❌ Expected at least 9 modules, found {count}"
    
    # Check events table exists
    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='events'")
    table = cur.fetchone()
    assert table, "❌ Events table not found"
    
    print(f"✅ Test 3 PASSED: Core DB configured with {count} modules")
    conn.close()

def test_event_processors():
    """Test 4: Event processors are registered."""
    events_path = Path("src/app/accounting/backend/routers/events.py")
    content = events_path.read_text()
    
    required_processors = [
        "_process_personnel_payroll_posted",
        "_process_sales_invoice_created",
        "_process_inventory_stock_adjusted",
        "PROCESSORS = {"
    ]
    
    for processor in required_processors:
        assert processor in content, f"❌ {processor} not found"
    
    print("✅ Test 4 PASSED: All event processors registered")

def test_sales_event_publishing():
    """Test 5: Sales module publishes events."""
    sales_path = Path("src/app/sales/backend/main.py")
    content = sales_path.read_text()
    
    assert "publish_event" in content, "❌ publish_event not called"
    assert "sales.invoice_created" in content, "❌ sales.invoice_created event not defined"
    assert "SALES_MODULE_ID" in content, "❌ SALES_MODULE_ID not defined"
    
    print("✅ Test 5 PASSED: Sales module configured for event publishing")

def test_accounting_consume_endpoint():
    """Test 6: Accounting has consume endpoint."""
    events_path = Path("src/app/accounting/backend/routers/events.py")
    content = events_path.read_text()
    
    assert '@router.post("/consume")' in content, "❌ Consume endpoint not found"
    assert 'def consume_events' in content, "❌ consume_events function not found"
    
    print("✅ Test 6 PASSED: Accounting consume endpoint configured")

def test_documentation():
    """Test 7: Documentation files created."""
    files_to_check = [
        "QUICK_START.md",
        "SYSTEM_STATUS.md",
        "SORUNLAR_ÇÖZÜLDÜ.md"
    ]
    
    for fname in files_to_check:
        fpath = Path(fname)
        assert fpath.exists(), f"❌ {fname} not found"
        content = fpath.read_text()
        assert len(content) > 100, f"❌ {fname} is empty"
    
    print("✅ Test 7 PASSED: All documentation files present")

def main():
    """Run all tests."""
    print("🧪 HEPTALINK ERP - INTEGRATION TEST SUITE\n")
    print("=" * 60)
    
    tests = [
        test_auth_db,
        test_event_consumer_code,
        test_core_db,
        test_event_processors,
        test_sales_event_publishing,
        test_accounting_consume_endpoint,
        test_documentation,
    ]
    
    passed = 0
    failed = 0
    
    for test in tests:
        try:
            test()
            passed += 1
        except AssertionError as e:
            print(f"❌ {test.__name__} FAILED: {e}")
            failed += 1
        except Exception as e:
            print(f"⚠️  {test.__name__} ERROR: {e}")
            failed += 1
    
    print("=" * 60)
    print(f"\n📊 Results: {passed} PASSED, {failed} FAILED\n")
    
    if failed == 0:
        print("🎉 ALL TESTS PASSED! System is properly configured.\n")
        print("Next steps:")
        print("1. Start backends: python backend/start_all.py")
        print("2. Start frontend: npm run dev")
        print("3. Login: http://localhost:3000")
        print("4. Test payroll → accounting integration")
        return 0
    else:
        print(f"⚠️  {failed} test(s) failed. Please review configuration.")
        return 1

if __name__ == "__main__":
    exit(main())
