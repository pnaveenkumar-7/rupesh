import React from 'react';
import { 
  ShieldAlert, 
  BarChart3, 
  Network, 
  Wifi, 
  Globe, 
  AppWindow, 
  Play, 
  FileText, 
  Volume2, 
  VolumeX, 
  Activity, 
  Radio, 
  Layers,
  Cpu,
  ChevronRight,
  LayoutDashboard,
  Trash2
} from 'lucide-react';

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  activeMode, 
  onToggleMode, 
  isTogglingMode,
  monitoringStatus,
  networkIntel,
  alertCount = 0,
  deviceCount = 0,
  domainCount = 0,
  processCount = 0,
  soundEnabled,
  setSoundEnabled,
  onOpenSimulate,
  onOpenClearModal,
  isOpen,
  setIsOpen
}) {
  const handleDownloadPDF = () => {
    const url = `http://localhost:8080/api/reports/incident-summary.pdf?mode=${activeMode || 'simulation'}`;
    window.open(url, '_blank');
  };

  const navItems = [
    {
      id: 'overall',
      label: 'Overall Command Center',
      subtitle: 'Complete 360° Visual Matrix',
      icon: LayoutDashboard,
      badge: 'ALL DATA',
      badgeColor: 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon shadow-neon-sm font-bold'
    },
    {
      id: 'analytics',
      label: 'Threat Analytics',
      subtitle: 'Live Ingestion & ML',
      icon: BarChart3,
      badge: alertCount > 0 ? `${alertCount} ALERTS` : 'READY',
      badgeColor: alertCount > 0 ? 'bg-rose-950 text-rose-400 border-rose-800' : 'bg-emerald-950 text-emerald-400 border-emerald-800'
    },
    {
      id: 'topology',
      label: 'Topology Matrix',
      subtitle: 'Interactive Node Map',
      icon: Network,
      badge: 'LIVE LASER',
      badgeColor: 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon'
    },
    {
      id: 'devices',
      label: 'Subnet Devices',
      subtitle: 'Hotspot & Wi-Fi Nodes',
      icon: Wifi,
      badge: `${deviceCount} NODES`,
      badgeColor: 'bg-emerald-950 text-emerald-300 border-emerald-800'
    },
    {
      id: 'domains',
      label: 'DNS & DGA Inspector',
      subtitle: 'Domain Threat Intel',
      icon: Globe,
      badge: `${domainCount} HOSTS`,
      badgeColor: 'bg-indigo-950 text-indigo-300 border-indigo-800'
    },
    {
      id: 'processes',
      label: 'Process Telemetry',
      subtitle: 'Endpoint EDR Sockets',
      icon: AppWindow,
      badge: `${processCount} APPS`,
      badgeColor: 'bg-amber-950 text-amber-300 border-amber-800'
    },
    {
      id: 'threatlab',
      label: 'Phishing / Malware / CMD',
      subtitle: 'Mail, Download & Prompt Lab',
      icon: ShieldAlert,
      badge: '3 DETECTORS',
      badgeColor: 'bg-rose-950 text-rose-300 border-rose-800 font-bold'
    }
  ];

  return (
    <aside className={`
      fixed inset-y-0 left-0 z-50 w-72 h-screen bg-cyber-black/95 backdrop-blur-xl border-r border-cyber-border
      flex flex-col overflow-hidden transition-transform duration-300 ease-in-out
      ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    `}>
      {/* 1. Header Brand */}
      <div className="shrink-0">
        <div className="p-5 border-b border-cyber-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 via-cyber-card to-cyber-black border border-cyber-neon/40 flex items-center justify-center shadow-neon-sm">
                <ShieldAlert className="w-5 h-5 text-cyber-neon" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyber-neon opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyber-neon"></span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-sm font-black tracking-wider text-white">AEGIS</span>
                <span className="font-mono text-xs font-bold px-1.5 py-0.2 rounded bg-cyber-neon text-cyber-black font-mono">SOC</span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono tracking-tight">AI LATERAL NDR DEFENSE</p>
            </div>
          </div>
        </div>

        {/* 2. Telemetry Stream Mode Switcher */}
        <div className="p-4 border-b border-cyber-border">
          <div className="text-[10px] font-mono font-bold tracking-wider text-slate-400 mb-2 uppercase flex items-center justify-between">
            <span>Telemetry Mode</span>
            <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${activeMode === 'wifi' ? 'bg-cyber-neon text-cyber-black font-bold' : 'bg-slate-800 text-slate-400'}`}>
              {activeMode === 'wifi' ? 'LIVE WI-FI' : 'SIMULATION'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 bg-cyber-card/80 rounded-xl border border-cyber-border">
            <button
              onClick={() => onToggleMode('simulation')}
              disabled={isTogglingMode}
              className={`py-2 px-2 rounded-lg text-xs font-mono font-bold transition flex flex-col items-center gap-0.5 ${
                activeMode === 'simulation'
                  ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span>Simulation</span>
            </button>
            <button
              onClick={() => onToggleMode('wifi')}
              disabled={isTogglingMode}
              className={`py-2 px-2 rounded-lg text-xs font-mono font-bold transition flex flex-col items-center gap-0.5 ${
                activeMode === 'wifi'
                  ? 'bg-cyber-neon text-cyber-black shadow-neon border border-cyber-neon'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Live Wi-Fi</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Independently Scrollable Navigation Links */}
      <nav className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1.5">
        <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Navigation Matrix
        </div>
        {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (setIsOpen) setIsOpen(false);
                }}
                className={`w-full text-left p-2.5 rounded-xl transition flex items-center justify-between group relative ${
                  isActive
                    ? 'bg-cyber-neon/10 border border-cyber-neon/50 text-white shadow-neon-sm'
                    : 'text-slate-400 hover:text-white hover:bg-cyber-card/70 border border-transparent'
                }`}
              >
                {/* Active Indicator Bar */}
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 bg-cyber-neon rounded-r shadow-neon"></span>
                )}

                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg transition ${
                    isActive
                      ? 'bg-cyber-neon text-cyber-black'
                      : 'bg-cyber-card text-slate-400 group-hover:text-cyber-neon'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-xs font-bold leading-tight ${isActive ? 'text-white' : 'text-slate-300'}`}>
                      {item.label}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </div>

                <span className={`text-[9px] font-mono px-2 py-0.5 rounded border ${item.badgeColor}`}>
                  {item.badge}
                </span>
              </button>
            );
          })}
      </nav>

      {/* 4. Bottom System Status & Quick Actions */}
      <div className="shrink-0 p-3.5 border-t border-cyber-border space-y-2.5 bg-cyber-darker/60">
        {/* Sensor Status Pill */}
        <div className="bg-cyber-card/90 border border-cyber-border p-2.5 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyber-neon opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyber-neon"></span>
            </span>
              <div>
              <div className="text-[11px] font-bold text-slate-200">
                {networkIntel?.wifi_info?.ssid ?? 'null'}
              </div>
              <div className="text-[10px] text-cyber-neon font-mono">
                {networkIntel?.wifi_info?.ip ?? 'null'}
              </div>
            </div>
          </div>
          <span className={`text-[9px] px-2 py-0.5 rounded border font-mono font-bold ${
            networkIntel ? 'bg-emerald-950 border-emerald-700 text-emerald-400' : 'bg-rose-950 border-rose-800 text-rose-400'
          }`}>
            {networkIntel ? 'ACTIVE' : 'OFFLINE'}
          </span>
        </div>

        {/* Quick Launch Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onOpenSimulate}
            className="flex items-center justify-center gap-1.5 p-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyber-neon hover:from-emerald-500 hover:to-cyber-neon-bright text-cyber-black text-[11px] font-mono font-bold shadow-neon-sm transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Attack Test
          </button>
          <button
            onClick={handleDownloadPDF}
            className="flex items-center justify-center gap-1.5 p-2 rounded-xl bg-cyber-card hover:bg-cyber-cardHover border border-cyber-border hover:border-cyber-neon/40 text-slate-200 text-[11px] font-mono font-bold transition"
            title="Download Executive Forensic PDF"
          >
            <FileText className="w-3.5 h-3.5 text-cyber-neon" />
            PDF Report
          </button>
        </div>

        {/* Siren Sound Toggle */}
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl border text-[11px] font-mono transition ${
            soundEnabled
              ? 'bg-rose-950/40 text-rose-300 border-rose-800/80 shadow-sm'
              : 'bg-cyber-card text-slate-400 border-cyber-border hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-500" />
            )}
            <span>Radar Threat Siren</span>
          </div>
          <span className="font-bold">{soundEnabled ? 'ARMED' : 'MUTED'}</span>
        </button>

        {/* Clear Data & Start Fresh Button */}
        <button
          onClick={onOpenClearModal}
          className="w-full flex items-center justify-center gap-2 p-2 rounded-xl bg-rose-950/30 hover:bg-rose-950/60 border border-rose-900/50 hover:border-rose-600 text-rose-400 text-[11px] font-mono font-bold transition shadow-sm"
          title="Clear Old Data & Start Fresh"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Data & Start Fresh</span>
        </button>
      </div>
    </aside>
  );
}
