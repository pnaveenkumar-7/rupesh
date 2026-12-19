import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 
  (typeof window !== 'undefined' ? `http://${window.location.hostname}:8080/api` : 'http://localhost:8080/api');

const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

export const fetchDashboardStats = async (mode = 'simulation') => {
  const modeParam = mode ? `?mode=${mode}` : '';
  const res = await api.get(`/dashboard-stats${modeParam}`);
  return res.data;
};

export const fetchAlerts = async (status = 'All', mode = 'simulation') => {
  const modeParam = mode ? `&mode=${mode}` : '';
  const res = await api.get(`/alerts?status_filter=${status}${modeParam}`);
  return res.data;
};

export const resolveAlert = async (alertId) => {
  const res = await api.patch(`/alerts/${alertId}/resolve`);
  return res.data;
};

export const fetchLogs = async (limit = 30, mode = 'simulation') => {
  const modeParam = mode ? `&mode=${mode}` : '';
  const res = await api.get(`/logs?limit=${limit}${modeParam}`);
  return res.data;
};

export const uploadCSV = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post('/upload-csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const predictSingleLog = async (logData) => {
  const res = await api.post('/predict', logData);
  return res.data;
};

export const loginAdmin = async (username, password) => {
  const res = await api.post('/login', { username, password });
  return res.data;
};

export const fetchSensorStatus = async () => {
  const res = await api.get('/sensor/status');
  return res.data;
};

export const toggleSensorMode = async (mode) => {
  const res = await api.post('/sensor/toggle', { mode });
  return res.data;
};

export const toggleRecording = async (recording) => {
  const res = await api.post('/sensor/recording', { recording });
  return res.data;
};

export const clearDatabaseLogs = async (mode = null) => {
  const modeParam = mode ? `?mode=${mode}` : '';
  const res = await api.delete(`/logs/clear${modeParam}`);
  return res.data;
};

export const fetchNetworkIntelligence = async () => {
  const res = await api.get('/network/full-intelligence');
  return res.data;
};

export const fetchBandwidth = async () => {
  const res = await api.get('/network/bandwidth');
  return res.data;
};

export const fetchConnectedDevices = async () => {
  const res = await api.get('/network/devices');
  return res.data;
};

export const rescanConnectedDevices = async () => {
  const res = await api.post('/network/rescan-devices');
  return res.data;
};

export const fetchVisitedDomains = async () => {
  const res = await api.get('/network/visited-domains');
  return res.data;
};

export const fetchAlertXAI = async (alertId) => {
  const res = await api.get(`/alerts/${alertId}/xai`);
  return res.data;
};

export const quarantineHost = async (ip, reason = 'Lateral Movement Isolation') => {
  const res = await api.post('/soar/quarantine-host', { ip, reason });
  return res.data;
};

export const unquarantineHost = async (ip) => {
  const res = await api.post('/soar/unquarantine-host', { ip });
  return res.data;
};

export const fetchQuarantinedHosts = async () => {
  const res = await api.get('/soar/quarantined-hosts');
  return res.data;
};

export const scanPhishing = async (payload) => {
  const res = await api.post('/scan/phishing', payload);
  return res.data;
};

export const scanMalwareFile = async (formData) => {
  const res = await api.post('/scan/malware', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return res.data;
};

export const scanMalwareUrl = async (payload) => {
  const res = await api.post('/scan/malware-url', payload);
  return res.data;
};

export const scanCommand = async (payload) => {
  const res = await api.post('/scan/command', payload);
  return res.data;
};

export const fetchCommandHistory = async () => {
  const res = await api.get('/scan/command-history');
  return res.data;
};

export const fetchDownloadsWatch = async () => {
  const res = await api.get('/scan/downloads-watch');
  return res.data;
};

export const fetchMailWatch = async () => {
  const res = await api.get('/scan/mail-watch');
  return res.data;
};

export const linkImapMail = async (payload) => {
  const res = await api.post('/scan/mail-link', payload);
  return res.data;
};

export default api;
