import React, { useState } from 'react';
import { 
  Activity, 
  ShieldAlert, 
  Wifi, 
  Network, 
  Globe, 
  AppWindow, 
  HardDrive, 
  Zap, 
  Flame, 
  AlertTriangle, 
  ShieldCheck, 
  Radio, 
  ArrowDownRight, 
  ArrowUpRight,
  Layers,
  Terminal,
  Lock,
  LayoutGrid,
  Table as TableIcon,
  Trash2
} from 'lucide-react';
import KPISummaryCards from './KPISummaryCards';
import ChartsSection from './ChartsSection';
import LiveAlertsTable from './LiveAlertsTable';
import RecentLogsTable from './RecentLogsTable';
import ConnectedDevicesTable from './ConnectedDevicesTable';
import VisitedDomainsTable from './VisitedDomainsTable';
import ProcessLeaderboardCard from './ProcessLeaderboardCard';
import TopologyGraph from './TopologyGraph';
import BandwidthSpeedMeter from './BandwidthSpeedMeter';
import WiFiRFCard from './WiFiRFCard';

// Visual Transformation Components
import MitreAttackMatrixVisual from './MitreAttackMatrixVisual';
import SubnetMeshVisual from './SubnetMeshVisual';
import GeoDgaMapVisual from './GeoDgaMapVisual';
import FlowFluxStreamVisual from './FlowFluxStreamVisual';

export default function OverallTab({
  stats,
  alerts = [],
  logs = [],
  networkIntel,
  activeMode,
  onResolveAlert,
  onRefresh,
  onOpenClearModal
}) {
  const isWifi = activeMode === 'wifi';
  const devices = networkIntel?.devices || [];
  const domains = networkIntel?.visited_domains || [];
  const processes = networkIntel?.processes || [];
  const bandwidth = networkIntel?.bandwidth || {};
  const wifiRf = networkIntel?.wifi_rf || {};

  const normalCount = stats?.normal_count ?? 0;
  const suspiciousCount = stats?.suspicious_count ?? 0;
  const attackCount = stats?.attack_count ?? 0;

  // View state toggles: 'visual' or 'table' or 'both'
  const [sec5View, setSec5View] = useState('both');
  const [sec6View, setSec6View] = useState('both');
  const [sec7View, setSec7View] = useState('both');
  const [sec9View, setSec9View] = useState('both');

  return (
    <div className="space-y-8 font-mono">
      {/* 1. Master SOC Overview Ribbon Banner */}
      <div className="cyber-card rounded-2xl p-5 border border-cyber-border-neon bg-gradient-to-r from-cyber-black via-cyber-card to-cyber-black relative overflow-hidden shadow-neon-sm">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyber-neon to-transparent"></div>

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-cyber-neon-dim border border-cyber-border-neon text-cyber-neon shadow-neon-sm">
              <Terminal className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-black text-white tracking-wider uppercase">
                  MASTER SOC COMMAND MATRIX // COMPLETE TELEMETRY
                </h1>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyber-neon text-cyber-black font-bold shadow-neon-sm">
                  360° VISUAL &amp; GRAPH MESH
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Real-time correlation across Network Packets, Subnet ARP Nodes, RF Layer 1/2, Endpoint Processes &amp; MITRE ATT&amp;CK.
              </p>
            </div>
          </div>

          {/* Quick Metrics Pills */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-cyber-black border border-cyber-border flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-cyber-neon" />
              <span className="text-slate-400">AP:</span>
              <span className="text-white font-bold">{wifiRf.ssid ?? 'null'}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-cyber-black border border-cyber-border flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-slate-400">HOSTS:</span>
              <span className="text-cyan-300 font-bold">{devices.length} ONLINE</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-cyber-black border border-cyber-border flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              <span className="text-slate-400">THREATS:</span>
              <span className="text-rose-400 font-bold">{attackCount} LATERAL</span>
            </div>

            {onOpenClearModal && (
              <button
                onClick={onOpenClearModal}
                className="px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/80 hover:border-rose-500 text-rose-300 hover:text-white flex items-center gap-1.5 transition shadow-sm"
                title="Clear old data and start fresh"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span className="font-bold">START FRESH</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Core KPI Counters */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-cyber-neon" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            SECTION 1 // TELEMETRY VOLUMES &amp; ML CLUSTER AUDIT
          </h2>
        </div>
        <KPISummaryCards
          normalCount={normalCount}
          suspiciousCount={suspiciousCount}
          attackCount={attackCount}
          monitoringStatus={isWifi ? 'Live Wi-Fi Active' : 'Simulation Active'}
          mode={activeMode}
          backendOnline={Boolean(stats)}
        />
      </div>

      {/* 3. Real-Time Network Bandwidth & Layer 1/2 Wireless RF Gauges */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Radio className="w-4 h-4 text-cyan-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            SECTION 2 // BANDWIDTH THROUGHPUT &amp; LAYER 1/2 RF HARDWARE
          </h2>
        </div>
        <BandwidthSpeedMeter bandwidth={bandwidth} />
        <WiFiRFCard wifiRf={wifiRf} />
      </div>

      {/* 4. Interactive Visual Topology & Laser Attack Paths */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Network className="w-4 h-4 text-cyber-neon" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            SECTION 3 // INTERACTIVE TOPOLOGY MATRIX &amp; ATTACK PATHS
          </h2>
        </div>
        <TopologyGraph
          devices={devices}
          alerts={alerts.length > 0 ? alerts : (stats?.recent_alerts || [])}
          onQuarantineSuccess={onRefresh}
        />
      </div>

      {/* 5. ML Threat Visualizations (Charts) */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-purple-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            SECTION 4 // BEHAVIORAL CLUSTERING &amp; TEMPORAL METRICS
          </h2>
        </div>
        <ChartsSection stats={stats} mode={activeMode} />
      </div>

      {/* 6. SECTION 5 // MITRE ATT&CK Incidents, XAI & SOAR Firewall Defense */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              SECTION 5 // MITRE ATT&amp;CK INCIDENTS, XAI &amp; SOAR FIREWALL DEFENSE
            </h2>
          </div>
          {/* Visual vs Table view mode selector */}
          <div className="flex items-center gap-1 bg-cyber-black p-1 rounded-lg border border-cyber-border text-[10px]">
            <button
              onClick={() => setSec5View('both')}
              className={`px-2 py-0.5 rounded transition ${sec5View === 'both' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Unified Matrix
            </button>
            <button
              onClick={() => setSec5View('visual')}
              className={`px-2 py-0.5 rounded transition ${sec5View === 'visual' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Kill-Chain Diagram
            </button>
            <button
              onClick={() => setSec5View('table')}
              className={`px-2 py-0.5 rounded transition ${sec5View === 'table' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Incident Table
            </button>
          </div>
        </div>

        {/* Visual Kill-Chain Tactical Matrix */}
        {(sec5View === 'visual' || sec5View === 'both') && (
          <MitreAttackMatrixVisual alerts={alerts} />
        )}

        {/* Incident Table */}
        {(sec5View === 'table' || sec5View === 'both') && (
          <LiveAlertsTable
            alerts={alerts.length > 0 ? alerts : (stats?.recent_alerts || [])}
            onResolveAlert={onResolveAlert}
            mode={activeMode}
          />
        )}
      </div>

      {/* 7. SECTION 6 // Subnet Hardware Inventory & Passive OS Fingerprinting */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 text-cyber-neon" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              SECTION 6 // SUBNET HARDWARE INVENTORY &amp; PASSIVE OS FINGERPRINTING
            </h2>
          </div>
          <div className="flex items-center gap-1 bg-cyber-black p-1 rounded-lg border border-cyber-border text-[10px]">
            <button
              onClick={() => setSec6View('both')}
              className={`px-2 py-0.5 rounded transition ${sec6View === 'both' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Unified Constellation
            </button>
            <button
              onClick={() => setSec6View('visual')}
              className={`px-2 py-0.5 rounded transition ${sec6View === 'visual' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Device Mesh Cards
            </button>
            <button
              onClick={() => setSec6View('table')}
              className={`px-2 py-0.5 rounded transition ${sec6View === 'table' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Table View
            </button>
          </div>
        </div>

        {/* Visual Subnet Node Constellation */}
        {(sec6View === 'visual' || sec6View === 'both') && (
          <SubnetMeshVisual devices={devices} />
        )}

        {/* Hardware Inventory Table */}
        {(sec6View === 'table' || sec6View === 'both') && (
          <ConnectedDevicesTable devices={devices} onRescan={onRefresh} />
        )}
      </div>

      {/* 8. SECTION 7 // Visited Endpoints & High-Entropy DGA Analysis */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              SECTION 7 // VISITED ENDPOINTS &amp; HIGH-ENTROPY DGA ANALYSIS (T1568.002)
            </h2>
          </div>
          <div className="flex items-center gap-1 bg-cyber-black p-1 rounded-lg border border-cyber-border text-[10px]">
            <button
              onClick={() => setSec7View('both')}
              className={`px-2 py-0.5 rounded transition ${sec7View === 'both' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Global Geo Matrix
            </button>
            <button
              onClick={() => setSec7View('visual')}
              className={`px-2 py-0.5 rounded transition ${sec7View === 'visual' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              CDN World Map &amp; DGA Gauge
            </button>
            <button
              onClick={() => setSec7View('table')}
              className={`px-2 py-0.5 rounded transition ${sec7View === 'table' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Table View
            </button>
          </div>
        </div>

        {/* Visual Geo Ray Tracker & Shannon Entropy Spectrum */}
        {(sec7View === 'visual' || sec7View === 'both') && (
          <GeoDgaMapVisual domains={domains} />
        )}

        {/* Visited Domains Table */}
        {(sec7View === 'table' || sec7View === 'both') && (
          <VisitedDomainsTable domains={domains} />
        )}
      </div>

      {/* 9. Host Process Leaderboard (EDR Telemetry) */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <AppWindow className="w-4 h-4 text-indigo-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            SECTION 8 // HOST APPLICATION NETWORK SOCKETS (EDR TELEMETRY)
          </h2>
        </div>
        <ProcessLeaderboardCard processes={processes} />
      </div>

      {/* 10. SECTION 9 // Ingested Network Flow Stream */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-slate-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              SECTION 9 // INGESTED NETWORK FLOW STREAM
            </h2>
          </div>
          <div className="flex items-center gap-1 bg-cyber-black p-1 rounded-lg border border-cyber-border text-[10px]">
            <button
              onClick={() => setSec9View('both')}
              className={`px-2 py-0.5 rounded transition ${sec9View === 'both' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Unified Stream
            </button>
            <button
              onClick={() => setSec9View('visual')}
              className={`px-2 py-0.5 rounded transition ${sec9View === 'visual' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              4-Stage Flux Funnel
            </button>
            <button
              onClick={() => setSec9View('table')}
              className={`px-2 py-0.5 rounded transition ${sec9View === 'table' ? 'bg-cyber-neon text-cyber-black font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Raw Packet Log
            </button>
          </div>
        </div>

        {/* Visual 4-Stage Ingestion Pipeline Funnel */}
        {(sec9View === 'visual' || sec9View === 'both') && (
          <FlowFluxStreamVisual logs={logs} mode={activeMode} />
        )}

        {/* Raw Flow Telemetry Table */}
        {(sec9View === 'table' || sec9View === 'both') && (
          <RecentLogsTable logs={logs} mode={activeMode} />
        )}
      </div>
    </div>
  );
}
