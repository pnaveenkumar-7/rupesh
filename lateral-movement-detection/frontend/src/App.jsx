import React, { useState, useEffect, useCallback, useRef } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import OverallTab from './components/OverallTab';
import ModeControllerBanner from './components/ModeControllerBanner';
import BandwidthSpeedMeter from './components/BandwidthSpeedMeter';
import WiFiRFCard from './components/WiFiRFCard';
import ProcessLeaderboardCard from './components/ProcessLeaderboardCard';
import KPISummaryCards from './components/KPISummaryCards';
import ChartsSection from './components/ChartsSection';
import LiveAlertsTable from './components/LiveAlertsTable';
import RecentLogsTable from './components/RecentLogsTable';
import ConnectedDevicesTable from './components/ConnectedDevicesTable';
import VisitedDomainsTable from './components/VisitedDomainsTable';
import TopologyGraph from './components/TopologyGraph';
import UploadModal from './components/UploadModal';
import QuickSimulateModal from './components/QuickSimulateModal';
import ClearDataModal from './components/ClearDataModal';
import ThreatLabTab from './components/ThreatLabTab';
import { audioAlert } from './utils/audioAlert';
import { 
  fetchDashboardStats, 
  fetchAlerts, 
  fetchLogs, 
  resolveAlert, 
  fetchSensorStatus, 
  toggleSensorMode,
  toggleRecording,
  clearDatabaseLogs,
  fetchNetworkIntelligence 
} from './services/api';

export default function App() {
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [sensorStatus, setSensorStatus] = useState(null);
  const [networkIntel, setNetworkIntel] = useState(null);
  const [activeMode, setActiveMode] = useState('simulation');
  const [activeTab, setActiveTab] = useState('overall'); // 'overall', 'analytics', 'topology', 'devices', 'domains', 'processes'
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isTogglingMode, setIsTogglingMode] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isSimulateOpen, setIsSimulateOpen] = useState(false);
  const [isClearOpen, setIsClearOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [errorNotice, setErrorNotice] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const lastAlertIdRef = useRef(null);

  const isBackendEnvEnabled = String(import.meta.env.VITE_BACKEND_IS_AVAILABLE ?? 'true').toLowerCase() !== 'false';

  const resetToOfflineState = useCallback(() => {
    setBackendOnline(false);
    setStats(null);
    setAlerts([]);
    setLogs([]);
    setSensorStatus(null);
    setNetworkIntel(null);
    setErrorNotice(null);
  }, []);

  const loadData = useCallback(async (silent = false, targetMode = null) => {
    if (!isBackendEnvEnabled) {
      resetToOfflineState();
      if (!silent) setIsRefreshing(false);
      return;
    }
    if (!silent) setIsRefreshing(true);
    const modeToFetch = targetMode || activeMode;
    try {
      const [statsData, alertsData, logsData, sensorData, intelData] = await Promise.all([
        fetchDashboardStats(modeToFetch),
        fetchAlerts('All', modeToFetch),
        fetchLogs(30, modeToFetch),
        fetchSensorStatus(),
        fetchNetworkIntelligence()
      ]);
      setBackendOnline(true);
      setStats(statsData);
      setAlerts(alertsData);
      setLogs(logsData);
      setSensorStatus(sensorData);
      setNetworkIntel(intelData);
      setErrorNotice(null);

      // Trigger Cyber Audio Siren if new High-Risk threat arrived
      if (alertsData && alertsData.length > 0) {
        const latest = alertsData[0];
        if (lastAlertIdRef.current !== null && latest.id !== lastAlertIdRef.current) {
          if (latest.risk_level === 'High Risk' && soundEnabled) {
            audioAlert.playThreatSiren();
          }
        }
        lastAlertIdRef.current = latest.id;
      }
    } catch (err) {
      console.warn('Backend API offline:', err);
      resetToOfflineState();
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  }, [activeMode, soundEnabled, isBackendEnvEnabled, resetToOfflineState]);

  // Initial load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Live polling for continuous telemetry stream & bandwidth updates
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadData(true);
    }, 2000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadData]);

  const handleToggleMode = async (newMode) => {
    try {
      setIsTogglingMode(true);
      setActiveMode(newMode);
      const res = await toggleSensorMode(newMode);
      if (res && res.sensor) {
        setSensorStatus(res.sensor);
      }
      await loadData(true, newMode);
    } catch (err) {
      console.warn('Sensor mode switch notice:', err);
    } finally {
      setIsTogglingMode(false);
    }
  };

  const handleToggleRecording = async () => {
    if (!sensorStatus) return;
    try {
      const newStatus = !sensorStatus.recording;
      const res = await toggleRecording(newStatus);
      if (res && res.sensor) {
        setSensorStatus(res.sensor);
      }
    } catch (err) {
      console.error('Failed to toggle DB recording:', err);
    }
  };

  const handleClearData = async (modeParam = null) => {
    try {
      await clearDatabaseLogs(modeParam);
      // Reset local state immediately for instant feedback
      setAlerts([]);
      setLogs([]);
      setStats(prev => prev ? {
        ...prev,
        total_flows: 0,
        normal_count: 0,
        suspicious_count: 0,
        attack_count: 0,
        recent_alerts: [],
        clusters: { cluster_0: 0, cluster_1: 0, cluster_2: 0 },
        protocols: { TCP: 0, UDP: 0, ICMP: 0, SMB: 0, RDP: 0 }
      } : null);
      lastAlertIdRef.current = null;
      // Refresh telemetry
      await loadData(false, activeMode);
    } catch (err) {
      console.error('Failed to clear data:', err);
      throw err;
    }
  };

  const handleClearLogs = async () => {
    setIsClearOpen(true);
  };

  const handleResolveAlert = async (alertId) => {
    try {
      await resolveAlert(alertId);
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, status: 'Resolved' } : a));
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-black text-slate-100 flex">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm md:hidden animate-fade-in"
        />
      )}

      {/* Cyberpunk Neon Green Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeMode={activeMode}
        onToggleMode={handleToggleMode}
        isTogglingMode={isTogglingMode}
        monitoringStatus={sensorStatus?.monitoring_status}
        networkIntel={networkIntel}
        alertCount={alerts.length}
        deviceCount={networkIntel?.devices?.length || 0}
        domainCount={networkIntel?.visited_domains?.length || 0}
        processCount={networkIntel?.processes?.length || 0}
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
        onOpenSimulate={() => setIsSimulateOpen(true)}
        onOpenClearModal={() => setIsClearOpen(true)}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 md:pl-72 flex flex-col min-w-0">
        {/* Top Header / Breadcrumb Bar */}
        <Navbar
          monitoringStatus={sensorStatus?.monitoring_status}
          onOpenUpload={() => setIsUploadOpen(true)}
          onOpenSimulate={() => setIsSimulateOpen(true)}
          onOpenClearModal={() => setIsClearOpen(true)}
          onRefresh={() => loadData()}
          isRefreshing={isRefreshing}
          autoRefresh={autoRefresh}
          setAutoRefresh={setAutoRefresh}
          activeMode={activeMode}
          activeTab={activeTab}
          networkIntel={networkIntel}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />

        {/* Main Body */}
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {errorNotice && (
            <div className="p-3 bg-amber-950/40 border border-amber-800 rounded-xl text-xs text-amber-300 font-mono">
              {errorNotice}
            </div>
          )}

          {/* Dual Mode Switcher Banner: Simulation vs Live Laptop Wi-Fi + Record to DB Control */}
          <ModeControllerBanner
            sensorStatus={sensorStatus}
            activeMode={activeMode}
            onToggleMode={handleToggleMode}
            isToggling={isTogglingMode}
            isRecording={sensorStatus?.recording}
            onToggleRecording={handleToggleRecording}
            onClearLogs={handleClearLogs}
          />

          {/* Live Network Bandwidth Speed Meter (Only shown in individual tabs) */}
          {activeTab !== 'overall' && (
            <>
              <BandwidthSpeedMeter bandwidth={networkIntel?.bandwidth} />
              <WiFiRFCard wifiRf={networkIntel?.wifi_rf} />
            </>
          )}

          {/* TAB 0: OVERALL COMMAND CENTER (All Telemetry Visualized) */}
          {activeTab === 'overall' && (
            <OverallTab
              stats={stats}
              alerts={alerts}
              logs={logs}
              networkIntel={networkIntel}
              activeMode={activeMode}
              onResolveAlert={handleResolveAlert}
              onRefresh={() => loadData(true)}
              onOpenClearModal={() => setIsClearOpen(true)}
              backendOnline={backendOnline}
            />
          )}

          {/* TAB 1: Core Threat Detection & ML Analytics */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              {/* KPI Summary Cards */}
              <KPISummaryCards
                normalCount={stats?.normal_count}
                suspiciousCount={stats?.suspicious_count}
                attackCount={stats?.attack_count}
                monitoringStatus={activeMode === 'wifi' ? 'Live Wi-Fi Active' : 'Simulation Active'}
                mode={activeMode}
                backendOnline={backendOnline}
              />

              {/* Visual Charts */}
              <ChartsSection stats={stats} mode={activeMode} />

              {/* Live Lateral Movement Alerts */}
              <LiveAlertsTable
                alerts={alerts.length > 0 ? alerts : (stats?.recent_alerts || [])}
                onResolveAlert={handleResolveAlert}
                mode={activeMode}
              />

              {/* Ingested Flows Table */}
              <RecentLogsTable logs={logs} mode={activeMode} />
            </div>
          )}

          {/* TAB 2: Subnet Devices (Hotspot & Wi-Fi Nodes) */}
          {activeTab === 'devices' && (
            <div>
              <ConnectedDevicesTable devices={networkIntel?.devices || []} onRescan={() => loadData(true)} />
            </div>
          )}

          {/* TAB 3: Visited Domains & Web Endpoints */}
          {activeTab === 'domains' && (
            <div>
              <VisitedDomainsTable domains={networkIntel?.visited_domains || []} />
            </div>
          )}

          {/* TAB 4: Host Process Leaderboard (EDR) */}
          {activeTab === 'processes' && (
            <div>
              <ProcessLeaderboardCard processes={networkIntel?.processes || []} />
            </div>
          )}

          {/* TAB 5: Interactive Visual Topology Map */}
          {activeTab === 'topology' && (
            <div>
              <TopologyGraph 
                devices={networkIntel?.devices || []} 
                alerts={alerts.length > 0 ? alerts : (stats?.recent_alerts || [])}
                onQuarantineSuccess={() => loadData(true)}
              />
            </div>
          )}

          {/* TAB 6: Phishing, Malware & Unauthorized CMD Lab */}
          {activeTab === 'threatlab' && (
            <ThreatLabTab
              soundEnabled={soundEnabled}
              onAlertCreated={() => loadData(true)}
            />
          )}
        </main>

        {/* Cyberpunk Footer */}
        <footer className="border-t border-cyber-border bg-cyber-darker/80 px-6 py-4 text-center text-xs font-mono text-slate-400">
          <p>
            AEGIS-NDR // LATERAL MOVEMENT DETECTION // HYBRID ML (SCALER + K-MEANS + RANDOM FOREST) // SOAR DEFENSE ACTIVE
          </p>
        </footer>
      </div>

      {/* Modals */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={() => {
          setIsUploadOpen(false);
          loadData();
        }}
      />

      <QuickSimulateModal
        isOpen={isSimulateOpen}
        onClose={() => setIsSimulateOpen(false)}
        activeMode={activeMode}
        onSuccess={() => {
          loadData(true);
        }}
      />

      <ClearDataModal
        isOpen={isClearOpen}
        onClose={() => setIsClearOpen(false)}
        onConfirmClear={handleClearData}
        activeMode={activeMode}
      />
    </div>
  );
}
