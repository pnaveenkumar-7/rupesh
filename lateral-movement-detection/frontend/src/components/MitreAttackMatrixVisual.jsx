import React from 'react';
import { 
  ShieldAlert, 
  Search, 
  Share2, 
  Key, 
  Radio, 
  UploadCloud, 
  Lock, 
  BrainCircuit, 
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

export default function MitreAttackMatrixVisual({ alerts = [], onOpenXAI, onQuarantine }) {
  // Map alerts to MITRE tactics
  const tactics = [
    {
      id: 'TA0007',
      name: '1. DISCOVERY',
      techniqueId: 'T1046',
      techniqueName: 'Network Service Discovery',
      icon: Search,
      color: 'text-amber-400',
      borderColor: 'border-amber-700/60',
      bgColor: 'bg-amber-950/20',
      severity: 'MEDIUM',
      description: 'Internal port scans, SYN sweeps, or tripping port 4455 deception honeypot.'
    },
    {
      id: 'TA0008',
      name: '2. LATERAL MOVEMENT',
      techniqueId: 'T1021.002',
      techniqueName: 'SMB / Admin Shares Pivot',
      icon: Share2,
      color: 'text-rose-400',
      borderColor: 'border-rose-700/60',
      bgColor: 'bg-rose-950/30',
      severity: 'CRITICAL',
      description: 'Admin share mounting (C$, ADMIN$), PsExec execution, or RDP hijacking (T1021.001).'
    },
    {
      id: 'TA0006',
      name: '3. CREDENTIAL ACCESS',
      techniqueId: 'T1078',
      techniqueName: 'Valid Accounts & Kerberos',
      icon: Key,
      color: 'text-purple-400',
      borderColor: 'border-purple-700/60',
      bgColor: 'bg-purple-950/20',
      severity: 'HIGH',
      description: 'Pass-the-Hash, Kerberoasting ticket abuse, or anomalous authentication bursts.'
    },
    {
      id: 'TA0011',
      name: '4. COMMAND & CONTROL',
      techniqueId: 'T1568.002',
      techniqueName: 'DGA Dynamic Resolution',
      icon: Radio,
      color: 'text-cyan-400',
      borderColor: 'border-cyan-700/60',
      bgColor: 'bg-cyan-950/20',
      severity: 'HIGH',
      description: 'High Shannon entropy domain queries used to evade static DNS reputation blocks.'
    },
    {
      id: 'TA0010',
      name: '5. EXFILTRATION',
      techniqueId: 'T1041',
      techniqueName: 'Exfiltration Over C2',
      icon: UploadCloud,
      color: 'text-red-400',
      borderColor: 'border-red-700/60',
      bgColor: 'bg-red-950/20',
      severity: 'CRITICAL',
      description: 'High-volume outbound file payloads transmitted following internal node traversal.'
    }
  ];

  // Count active alerts per tactic
  const getAlertsForTactic = (techniqueId) => {
    return alerts.filter(a => {
      if (a.mitre_id === techniqueId) return true;
      if (techniqueId === 'T1021.002' && (a.protocol?.includes('SMB') || a.protocol?.includes('RDP') || a.mitre_id === 'T1021.001')) return true;
      if (techniqueId === 'T1046' && (a.protocol?.includes('SSH') || a.alert_message?.includes('Honeypot') || a.alert_message?.includes('Scan'))) return true;
      return false;
    });
  };

  return (
    <div className="space-y-4">
      {/* Tactical Kill Chain Pathway Header */}
      <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-cyber-border pb-2">
        <span className="text-cyber-neon font-bold">MITRE ATT&amp;CK ENTERPRISE KILL-CHAIN PROGRESSION</span>
        <span className="text-slate-500">CORRELATED FROM REAL-TIME BEHAVIORAL VECTORS</span>
      </div>

      {/* 5-Column Tactical Card Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {tactics.map((tactic, idx) => {
          const Icon = tactic.icon;
          const matchedAlerts = getAlertsForTactic(tactic.techniqueId);
          const hasThreat = matchedAlerts.length > 0;

          return (
            <div
              key={idx}
              className={`cyber-card rounded-xl p-4 border transition duration-200 flex flex-col justify-between relative overflow-hidden group ${
                hasThreat 
                  ? `${tactic.borderColor} ${tactic.bgColor} shadow-neon-sm` 
                  : 'border-cyber-border hover:border-slate-700'
              }`}
            >
              {/* Active Threat Pulsing Banner */}
              {hasThreat && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500 animate-pulse"></div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-bold text-slate-400">
                    {tactic.id}
                  </span>
                  <div className={`p-1.5 rounded-lg bg-cyber-black border border-cyber-border ${tactic.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <h3 className="text-xs font-bold text-white tracking-tight mb-1">
                  {tactic.name}
                </h3>
                
                <div className="inline-block px-1.5 py-0.5 rounded bg-cyber-black text-[10px] font-mono font-bold text-cyber-neon border border-cyber-border mb-2">
                  {tactic.techniqueId}
                </div>

                <p className="text-[10px] text-slate-400 leading-relaxed font-mono">
                  {tactic.description}
                </p>
              </div>

              {/* Status / Active Threats Footnote */}
              <div className="mt-4 pt-3 border-t border-cyber-border/80 flex items-center justify-between">
                <div>
                  <span className="text-[9px] text-slate-500 font-mono block">TACTICAL STATUS</span>
                  <span className={`text-[10px] font-bold font-mono ${hasThreat ? 'text-rose-400 animate-pulse' : 'text-slate-400'}`}>
                    {hasThreat ? `● ${matchedAlerts.length} THREAT DETECTED` : '○ BASELINE SECURE'}
                  </span>
                </div>

                {hasThreat && matchedAlerts[0] && (
                  <button
                    onClick={() => onOpenXAI && onOpenXAI(matchedAlerts[0].id)}
                    className="p-1 rounded bg-cyber-neon-dim text-cyber-neon hover:bg-cyber-neon hover:text-cyber-black border border-cyber-border-neon transition"
                    title="Inspect XAI Breakdown"
                  >
                    <BrainCircuit className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
