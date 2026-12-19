import React, { useState } from 'react';
import { 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  ShieldAlert, 
  ArrowRight, 
  Filter, 
  BrainCircuit, 
  Lock, 
  CheckCircle2,
  ExternalLink 
} from 'lucide-react';
import XAIModal from './XAIModal';
import { quarantineHost } from '../services/api';

export default function LiveAlertsTable({ alerts, onResolveAlert }) {
  const [filter, setFilter] = useState('All');
  const [activeXAIAlertId, setActiveXAIAlertId] = useState(null);
  const [quarantiningId, setQuarantiningId] = useState(null);
  const [quarantinedIps, setQuarantinedIps] = useState(new Set());

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'All') return true;
    return alert.status === filter;
  });

  const handleInlineQuarantine = async (alert) => {
    const ip = alert.src_ip || '192.168.1.105';
    try {
      setQuarantiningId(alert.id);
      await quarantineHost(ip, `Autonomous 1-Click Isolation from Alert #${alert.id}`);
      setQuarantinedIps(prev => new Set([...prev, ip]));
    } catch (err) {
      alert('Quarantine failed: ' + err.message);
    } finally {
      setQuarantiningId(null);
    }
  };

  return (
    <>
      <div className="cyber-card rounded-2xl overflow-hidden mb-8 border border-cyber-border">
        {/* Header */}
        <div className="p-5 border-b border-cyber-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-cyber-darker/60">
          <div>
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-cyber-danger animate-pulse" />
              <h2 className="text-sm font-mono font-bold tracking-wider text-white uppercase">
                LATERAL MOVEMENT &amp; MITRE ATT&amp;CK INCIDENTS
              </h2>
              <span className="bg-rose-950/80 text-rose-300 text-[10px] px-2.5 py-0.5 rounded border border-rose-800 font-mono font-bold">
                {filteredAlerts.filter(a => a.status === 'Open').length} ACTIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              Real-time hybrid ML inference with Explainable AI (XAI) feature attribution &amp; SOAR host quarantine.
            </p>
          </div>

          {/* Filter buttons */}
          <div className="flex items-center gap-1.5 bg-cyber-black p-1 rounded-xl border border-cyber-border">
            <Filter className="w-3.5 h-3.5 text-cyber-neon ml-2" />
            {['All', 'Open', 'Resolved'].map(tab => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`text-xs font-mono px-3 py-1 rounded-lg transition ${
                  filter === tab
                    ? 'bg-cyber-neon text-cyber-black font-bold shadow-neon-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-cyber-card/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-cyber-border">
              <tr>
                <th className="py-3 px-4">RISK &amp; MITRE ID</th>
                <th className="py-3 px-4">INCIDENT SIGNATURE</th>
                <th className="py-3 px-4">SOURCE HOST</th>
                <th className="py-3 px-4">TARGET HOST</th>
                <th className="py-3 px-4">PROTOCOL</th>
                <th className="py-3 px-4">TIMESTAMP</th>
                <th className="py-3 px-4 text-right">DEFENSE ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/60">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-500 font-mono">
                    No active threat alerts matching current filter.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map(alert => {
                  const isHighRisk = alert.risk_level === 'High Risk';
                  const isOpen = alert.status === 'Open';
                  const isQuarantined = alert.is_quarantined === 1 || quarantinedIps.has(alert.src_ip);
                  const isQuarantining = quarantiningId === alert.id;

                  return (
                    <tr
                      key={alert.id}
                      className={`transition duration-150 ${
                        isOpen && isHighRisk 
                          ? 'bg-rose-950/20 hover:bg-rose-950/35 border-l-4 border-rose-500' 
                          : isOpen 
                          ? 'bg-amber-950/15 hover:bg-amber-950/25 border-l-4 border-amber-500' 
                          : 'hover:bg-cyber-card/40 opacity-70'
                      }`}
                    >
                      {/* Risk Badge & MITRE ATT&CK Tag */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          {isHighRisk ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-900/60 text-rose-300 border border-rose-700/80 font-bold text-[10px]">
                              <AlertCircle className="w-3 h-3 text-rose-400" />
                              Lateral Movement
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-900/50 text-amber-300 border border-amber-700/60 font-medium text-[10px]">
                              <Clock className="w-3 h-3 text-amber-400" />
                              Recon Probe
                            </span>
                          )}

                          <div>
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyber-card border border-cyber-border text-cyber-neon font-bold text-[10px]">
                              {alert.mitre_id || 'T1021.002'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Alert Message */}
                      <td className="py-3 px-4 max-w-sm">
                        <div className="font-semibold text-slate-200">
                          {alert.alert_message}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-slate-400 font-mono">
                            ID: #{alert.id} • TTP: {alert.technique_name || 'SMB/Windows Shares'}
                          </span>
                          {isQuarantined && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-600 text-[9px] font-bold animate-pulse">
                              [HOST ISOLATED]
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Source IP */}
                      <td className="py-3 px-4 text-cyber-neon font-bold whitespace-nowrap">
                        {alert.src_ip || '192.168.1.105'}
                      </td>

                      {/* Target IP */}
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <ArrowRight className="w-3 h-3 text-slate-500" />
                          <span>{alert.dst_ip || '192.168.1.5'}</span>
                        </div>
                      </td>

                      {/* Protocol */}
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-cyber-card border border-cyber-border text-slate-300 text-[11px]">
                          {alert.protocol || 'TCP/SMB'}
                        </span>
                      </td>

                      {/* Timestamp */}
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap text-[11px]">
                        {alert.detected_at}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {/* Explainable AI Button */}
                          <button
                            onClick={() => setActiveXAIAlertId(alert.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyber-neon-dim hover:bg-cyber-neon text-cyber-neon hover:text-cyber-black border border-cyber-border-neon text-[11px] font-bold transition shadow-neon-sm"
                            title="Inspect Explainable AI feature attribution and MITRE details"
                          >
                            <BrainCircuit className="w-3.5 h-3.5" />
                            XAI Verdict
                          </button>

                          {/* 1-Click SOAR Quarantine */}
                          <button
                            onClick={() => handleInlineQuarantine(alert)}
                            disabled={isQuarantined || isQuarantining}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
                              isQuarantined
                                ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                                : 'bg-rose-950/80 hover:bg-rose-900 text-rose-200 border-rose-700 shadow-danger-neon'
                            }`}
                            title={isQuarantined ? 'Host is already isolated' : 'Execute Windows Firewall Drop rule on attacker IP'}
                          >
                            {isQuarantined ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />
                                Quarantined
                              </>
                            ) : isQuarantining ? (
                              <span>Blocking...</span>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                Quarantine
                              </>
                            )}
                          </button>

                          {/* Resolve Button */}
                          {isOpen && (
                            <button
                              onClick={() => onResolveAlert(alert.id)}
                              className="px-2.5 py-1 rounded-lg bg-cyber-card hover:bg-cyber-cardHover text-slate-300 hover:text-white border border-cyber-border text-[11px] transition"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explainable AI Modal */}
      {activeXAIAlertId && (
        <XAIModal
          alertId={activeXAIAlertId}
          onClose={() => setActiveXAIAlertId(null)}
          onQuarantineSuccess={(ip) => {
            setQuarantinedIps(prev => new Set([...prev, ip]));
          }}
        />
      )}
    </>
  );
}
