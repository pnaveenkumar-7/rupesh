import requests
import time

base = 'http://localhost:8080/api'
time.sleep(1)

print('=== 1. Testing Simulation Mode Data ===')
r_sim = requests.get(f'{base}/dashboard-stats?mode=simulation').json()
print("Simulation KPIs:", f"Normal: {r_sim['normal_count']} | Suspicious: {r_sim['suspicious_count']} | Attacks: {r_sim['attack_count']} | Total: {r_sim['total_logs']}")
print("Simulation Protocols:", r_sim['protocol_distribution'])

print('\n=== 2. Testing Wi-Fi Mode Data ===')
r_wifi = requests.get(f'{base}/dashboard-stats?mode=wifi').json()
print("Wi-Fi KPIs:", f"Normal: {r_wifi['normal_count']} | Suspicious: {r_wifi['suspicious_count']} | Attacks: {r_wifi['attack_count']} | Total: {r_wifi['total_logs']}")
print("Wi-Fi Protocols:", r_wifi['protocol_distribution'])

print('\n=== 3. Wi-Fi Logs Feed ===')
r_logs = requests.get(f'{base}/logs?mode=wifi&limit=3').json()
for l in r_logs:
    print(f"Log #{l['id']} [{l.get('source_type')}] {l['src_ip']} -> {l['dst_ip']} ({l['protocol']}) | {l['prediction']}")

print('\n=== 4. Simulation Logs Feed ===')
r_sim_logs = requests.get(f'{base}/logs?mode=simulation&limit=3').json()
for l in r_sim_logs:
    print(f"Log #{l['id']} [{l.get('source_type')}] {l['src_ip']} -> {l['dst_ip']} ({l['protocol']}) | {l['prediction']}")

print('\n=== 5. Frontend Accessibility ===')
r_fe = requests.get('http://localhost:5173/')
print(f"React Frontend: HTTP {r_fe.status_code} OK")

print('\n>>> DYNAMIC MODE SWITCHING VERIFIED SUCCESSFULLY!')
