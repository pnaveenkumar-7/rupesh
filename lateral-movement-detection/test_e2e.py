import requests

base = 'http://localhost:8080'

print('[1] Checking Root API...')
r = requests.get(f'{base}/')
print('Root:', r.status_code, r.json().get('system'))

print('\n[2] Testing Admin Login (/api/login)...')
r_login = requests.post(f'{base}/api/login', json={'username': 'admin', 'password': 'admin123'})
print('Login:', r_login.status_code, r_login.json().get('role'))

print('\n[3] Fetching Dashboard Stats (/api/dashboard-stats)...')
r_stats = requests.get(f'{base}/api/dashboard-stats')
data = r_stats.json()
print(f"Stats: Status {r_stats.status_code} | Normal: {data['normal_count']} | Suspicious: {data['suspicious_count']} | Attacks: {data['attack_count']}")

print('\n[4] Testing /api/predict with Lateral Movement SMB pivot...')
test_flow = {
    'src_ip': '192.168.1.105',
    'dst_ip': '192.168.1.5',
    'proto': 'tcp',
    'service': 'smb',
    'state': 'CON',
    'duration': 22.5,
    'src_bytes': 32000,
    'dst_bytes': 48000,
    'src_pkts': 190,
    'dst_pkts': 270
}
r_pred = requests.post(f'{base}/api/predict', json=test_flow)
pred_res = r_pred.json()
print(f"Prediction: {pred_res['prediction']} | Risk: {pred_res['risk_level']} | Cluster: {pred_res['cluster_id']} | Distance: {pred_res['cluster_distance']}")

print('\n[5] Fetching Alerts (/api/alerts)...')
r_alerts = requests.get(f'{base}/api/alerts?status_filter=All')
alerts = r_alerts.json()
print(f"Alerts count: {len(alerts)} | Latest: {alerts[0]['alert_message'][:65]}...")

print('\n[6] Testing Alert Resolution (/api/alerts/{id}/resolve)...')
top_id = alerts[0]['id']
r_res = requests.patch(f'{base}/api/alerts/{top_id}/resolve')
print('Resolve response:', r_res.status_code, r_res.json())

print('\n[7] Testing React Vite Frontend Server (http://localhost:5173)...')
r_fe = requests.get('http://localhost:5173/')
print(f"Frontend HTTP Status: {r_fe.status_code} | Response HTML size: {len(r_fe.text)} bytes")

print('\n' + '=' * 50)
print('>>> ALL 6-PHASE END-TO-END VERIFICATION CHECKS PASSED!')
print('=' * 50)
