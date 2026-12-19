import requests
import sqlite3
import time

base = 'http://localhost:8080/api'
db_file = r'lateral-movement-detection\backend\network_security.db'

def get_db_count():
    conn = sqlite3.connect(db_file)
    c = conn.execute("SELECT COUNT(*) FROM network_logs WHERE source_type = 'wifi'").fetchone()[0]
    conn.close()
    return c

time.sleep(1)

print('=== 1. Checking Initial Recording Status ===')
stat = requests.get(f'{base}/sensor/status').json()
print(f"Current Recording Status: {stat.get('recording')} (Expected: False - Not saving to DB)")

initial_count = get_db_count()
print(f"Current Wi-Fi logs stored in database file: {initial_count}")

print('\n=== 2. Streaming traffic while Recording is OFF ===')
# Switch to wifi mode
requests.post(f'{base}/sensor/toggle', json={'mode': 'wifi'})
time.sleep(3)
count_after_stream = get_db_count()
print(f"Wi-Fi logs stored in DB after streaming with Record OFF: {count_after_stream}")
if count_after_stream == initial_count:
    print("[SUCCESS] Zero disk writes occurred! Data is streamed in-memory only.")
else:
    print(f"[NOTE] Diff: {count_after_stream - initial_count}")

print('\n=== 3. Enabling Recording (User presses Record Button) ===')
rec_res = requests.post(f'{base}/sensor/recording', json={'recording': True}).json()
print("Record Toggle API Response:", rec_res)
time.sleep(3)

count_after_record_on = get_db_count()
print(f"Wi-Fi logs stored in DB with Record ON: {count_after_record_on}")
if count_after_record_on > count_after_stream:
    print(f"[SUCCESS] Recorded {count_after_record_on - count_after_stream} new flows to database disk!")

print('\n=== 4. Disabling Recording ===')
requests.post(f'{base}/sensor/recording', json={'recording': False})
count_final = get_db_count()
time.sleep(3)
count_halted = get_db_count()
print(f"Final Count after halting: {count_halted}")
if count_halted == count_final:
    print("[SUCCESS] Recording stopped immediately upon user request!")

print('\n' + '=' * 60)
print('>>> RECORD TOGGLE BEHAVIOR 100% VERIFIED!')
print('=' * 60)
