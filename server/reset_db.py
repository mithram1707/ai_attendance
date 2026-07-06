import sqlite3
import os

DB = 'data/attendance.db'

# Remove old db
if os.path.exists(DB):
    os.remove(DB)
    print("Old database removed")

# Create fresh database
conn = sqlite3.connect(DB)
c = conn.cursor()
c.execute('''CREATE TABLE users
             (id INTEGER PRIMARY KEY, name TEXT UNIQUE, roll_no TEXT DEFAULT "", created_at TEXT)''')
c.execute('''CREATE TABLE attendance
             (id INTEGER PRIMARY KEY, user_id INTEGER, date TEXT,
              check_in TEXT, check_out TEXT, status TEXT DEFAULT "present")''')
conn.commit()
conn.close()
print("Fresh database created successfully!")
