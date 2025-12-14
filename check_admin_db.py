import sqlite3
conn = sqlite3.connect('admin-api/data/admin.db')
cur = conn.cursor()
cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = cur.fetchall()
print('Tables:', [t[0] for t in tables])
if 'user' in [t[0] for t in tables]:
    cur.execute('SELECT email FROM user')
    users = cur.fetchall()
    print(f'Users: {len(users)} rows')
    for u in users:
        print(f'  - {u[0]}')
