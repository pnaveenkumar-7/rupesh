import React from 'react';
import { 
  ShieldAlert, 
  Activity, 
  Upload, 
  Play, 
  RefreshCw, 
  FileText, 
  Volume2, 
  VolumeX, 
  Menu, 
  Wifi, 
  Radio, 
  Terminal,
  Trash2
} from 'lucide-react';

export default function Navbar({ 
  monitoringStatus, 
  onOpenUpload, 
  onOpenSimulate, 
  onOpenClearModal,
  onRefresh, 
  isRefreshing, 
  autoRefresh, 
  setAutoRefresh,
  activeMode,
  activeTab,
  networkIntel,
  onToggleSidebar
}) {
  const tabTitles = {
    overall: 'OVERALL MASTER SOC COMMAND MATRIX // COMPLETE TELEMETRY',
    analytics: 'THREAT INGESTION & HYBRID ML ANALYTICS',
    topology: 'INTERACTIVE TOPOLOGY GRAPH MATRIX',
    devices: 'SUBNET DEVICE INVENTORY & RECON',
    domains: 'VISITED ENDPOINTS & DGA INSPECTION',
    processes: 'ENDPOINT PROCESS TELEMETRY (EDR)',
    threatlab: 'ATTACK LAB // PHISHING, MALWARE & UNAUTHORIZED CMD'
  };

  return (
    <header className="bg-cyber-black/80 backdrop-blur-md border-b border-cyber-border sticky top-0 z-40 px-4 lg:px-8 py-3">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile Toggle & Active Breadcrumb */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-xl bg-cyber-card border border-cyber-border text-slate-300 hover:text-cyber-neon hover:border-cyber-border-neon md:hidden transition"
            title="Toggle Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyber-card border border-cyber-border text-[11px] font-mono text-slate-400">
              <Terminal className="w-3.5 h-3.5 text-cyber-neon" />
              <span>TERMINAL //</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs sm:text-sm font-mono font-bold tracking-wider text-cyber-neon uppercase">
                  {tabTitles[activeTab] || 'CYBER SOC INTELLIGENCE'}
                </h2>
                <span className="hidden md:inline-block text-[9px] px-2 py-0.5 rounded-full bg-cyber-neon-dim border border-cyber-border-neon text-cyber-neon font-mono font-bold">
                  {activeMode === 'wifi' ? 'REAL-TIME 802.11 STREAM' : 'SIMULATION STREAM'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Network Badges & Quick Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Subnet IP Badge */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyber-card border border-cyber-border text-xs font-mono">
            <Wifi className="w-3.5 h-3.5 text-cyber-neon" />
            <span className="text-slate-400">DEFENSE IP:</span>
            <span className="text-white font-bold">{networkIntel?.wifi_info?.ip ?? 'null'}</span>
          </div>

          {/* Auto Refresh Switch */}
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`text-xs font-mono px-3 py-1.5 rounded-xl border transition flex items-center gap-1.5 ${
              autoRefresh 
                ? 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon shadow-neon-sm' 
                : 'bg-cyber-card text-slate-400 border-cyber-border hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">STREAM:</span>
            <span className="font-bold">{autoRefresh ? 'ACTIVE' : 'PAUSED'}</span>
          </button>

          {/* Manual Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-xl bg-cyber-card border border-cyber-border text-slate-300 hover:text-cyber-neon hover:border-cyber-border-neon hover:bg-cyber-cardHover transition shadow-sm"
            title="Refresh Security Telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-cyber-neon' : ''}`} />
          </button>

          {/* Upload CSV */}
          <button
            onClick={onOpenUpload}
            className="hidden sm:flex items-center gap-1.5 bg-cyber-card hover:bg-cyber-cardHover text-slate-200 border border-cyber-border hover:border-cyber-border-neon text-xs font-mono font-semibold px-3 py-1.5 rounded-xl transition"
          >
            <Upload className="w-3.5 h-3.5 text-cyber-neon" />
            Upload CSV
          </button>

          {/* Clear Old Data & Start Fresh */}
          <button
            onClick={onOpenClearModal}
            className="flex items-center gap-1.5 bg-cyber-card hover:bg-rose-950/40 text-slate-300 hover:text-rose-400 border border-cyber-border hover:border-rose-800/80 text-xs font-mono px-3 py-1.5 rounded-xl transition shadow-sm"
            title="Clear Old Data & Start Fresh"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden md:inline">Clear Data</span>
          </button>

          {/* Quick Simulation Trigger */}
          <button
            onClick={onOpenSimulate}
            className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-cyber-neon hover:from-emerald-500 hover:to-cyber-neon-bright text-cyber-black text-xs font-mono font-bold px-3 py-1.5 rounded-xl shadow-neon-sm transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">Simulate Attack</span>
            <span className="sm:hidden">Sim</span>
          </button>
        </div>
      </div>
    </header>
  );
}
