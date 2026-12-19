import React from 'react';
import { ShieldCheck, AlertTriangle, Flame, Radio, Activity } from 'lucide-react';

export default function KPISummaryCards({ normalCount, suspiciousCount, attackCount, monitoringStatus, mode, backendOnline = true }) {
  const isWifi = mode === 'wifi';
  const safeNormal = backendOnline ? (normalCount ?? 0) : 0;
  const safeSuspicious = backendOnline ? (suspiciousCount ?? 0) : 0;
  const safeAttack = backendOnline ? (attackCount ?? 0) : 0;

  const cards = [
    {
      title: isWifi ? 'NORMAL WI-FI FLOWS' : 'NORMAL BASELINE',
      value: safeNormal.toLocaleString(),
      subtitle: backendOnline ? (isWifi ? 'Verified local subnet telemetry' : 'Unsupervised Cluster 0 baseline') : 'null (Backend Offline)',
      icon: ShieldCheck,
      color: 'text-cyber-neon',
      bgGlow: 'hover:shadow-neon-sm',
      borderColor: 'border-cyber-border-neon/60',
      badge: backendOnline ? (isWifi ? 'LIVE WIRE' : 'CLUSTER 0') : 'OFFLINE',
      badgeStyle: 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon'
    },
    {
      title: isWifi ? 'ANOMALOUS PROBES' : 'SUSPICIOUS TRAFFIC',
      value: safeSuspicious.toLocaleString(),
      subtitle: backendOnline ? (isWifi ? 'Port sweeps & SYN handshake scans' : 'Unsupervised Cluster 1 deviations') : 'null (Backend Offline)',
      icon: AlertTriangle,
      color: 'text-amber-400',
      bgGlow: 'hover:shadow-lg',
      borderColor: 'border-amber-700/40',
      badge: backendOnline ? 'CLUSTER 1' : 'OFFLINE',
      badgeStyle: 'bg-amber-950/60 text-amber-400 border-amber-800'
    },
    {
      title: isWifi ? 'LATERAL ATTACK PIVOTS' : 'LATERAL THREATS',
      value: safeAttack.toLocaleString(),
      subtitle: backendOnline ? (isWifi ? 'Intercepted SMB / RDP pivot attempts' : 'Random Forest High-Risk Alerts') : 'null (Backend Offline)',
      icon: Flame,
      color: 'text-rose-400',
      bgGlow: 'hover:shadow-danger-neon',
      borderColor: 'border-rose-700/50',
      badge: !backendOnline ? 'OFFLINE' : (safeAttack > 0 ? 'ACTION REQ' : 'GUARDED'),
      badgeStyle: 'bg-rose-950/60 text-rose-400 border-rose-800 animate-pulse'
    },
    {
      title: 'TELEMETRY SENSOR',
      value: !backendOnline ? 'null' : (isWifi ? 'LIVE 802.11' : 'SYNTHETIC'),
      subtitle: !backendOnline ? 'Backend unavailable (0 / null)' : (isWifi ? 'Capturing physical Wi-Fi adapter' : 'UNSW-NB15 flow benchmark'),
      icon: Radio,
      color: 'text-cyan-400',
      bgGlow: 'hover:shadow-cyan-neon',
      borderColor: 'border-cyan-800/40',
      badge: !backendOnline ? 'OFFLINE' : (isWifi ? 'REAL PACKETS' : 'BENCHMARK'),
      badgeStyle: 'bg-cyan-950/60 text-cyan-400 border-cyan-800'
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, idx) => {
        const IconComponent = card.icon;
        return (
          <div
            key={idx}
            className={`cyber-card rounded-2xl p-5 border ${card.borderColor} ${card.bgGlow} relative overflow-hidden group`}
          >
            {/* Top scanning accent line */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyber-neon to-transparent opacity-30 group-hover:opacity-100 transition duration-500"></div>

            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                {card.title}
              </span>
              <div className={`p-2 rounded-xl bg-cyber-card border border-cyber-border ${card.color}`}>
                <IconComponent className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline gap-2 mb-1">
              <span className={`text-3xl font-mono font-black tracking-tight ${card.color}`}>
                {card.value}
              </span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${card.badgeStyle}`}>
                {card.badge}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 mt-2 font-mono">
              {card.subtitle}
            </p>
          </div>
        );
      })}
    </div>
  );
}
