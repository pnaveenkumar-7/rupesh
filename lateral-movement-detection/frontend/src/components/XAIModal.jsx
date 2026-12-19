import React, { useState, useEffect } from 'react';
import { 
  X, 
  ShieldAlert, 
  BrainCircuit, 
  ExternalLink, 
  Sliders, 
  GitBranch, 
  Lock, 
  CheckCircle2, 
  AlertTriangle,
  Flame,
  ArrowRight
} from 'lucide-react';
import { fetchAlertXAI, quarantineHost } from '../services/api';

export default function XAIModal({ alertId, onClose, onQuarantineSuccess }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quarantining, setQuarantining] = useState(false);
  const [isQuarantined, setIsQuarantined] = useState(false);

  useEffect(() => {
    if (!alertId) return;
    setLoading(true);
    fetchAlertXAI(alertId)
      .then(res => {
        setData(res);
        setIsQuarantined(res.is_quarantined);
      })
      .catch(err => console.error('Failed to load XAI details:', err))
      .finally(() => setLoading(false));
  }, [alertId]);

  const handleQuarantine = async () => {
    if (!data?.src_ip || data.src_ip === 'Unknown') return;
    try {
      setQuarantining(true);
      await quarantineHost(data.src_ip, `Quarantined via XAI Verdict - Alert #${alertId}`);
      setIsQuarantined(true);
      if (onQuarantineSuccess) onQuarantineSuccess(data.src_ip);
    } catch (err) {
      alert('Failed to quarantine host: ' + err.message);
    } finally {
      setQuarantining(false);
    }
  };

  if (!alertId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-950 border border-indigo-700/60 text-indigo-400">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Explainable AI (XAI) Threat Verdict</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 border border-indigo-700 text-indigo-300 font-mono">
                  Alert #{alertId}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Random Forest feature attribution weights, K-Means clustering deviation &amp; MITRE ATT&amp;CK alignment.
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">Deconstructing Random Forest decision trees &amp; MITRE mappings...</p>
            </div>
          ) : !data ? (
            <div className="py-12 text-center text-rose-400 text-sm">
              Failed to load explainable AI data for this alert.
            </div>
          ) : (
            <>
              {/* MITRE ATT&CK Matrix Card */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-rose-950 border border-rose-700 text-rose-300 font-mono font-bold text-xs">
                      {data.mitre?.id || 'T1021.002'}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {data.mitre?.name || 'Remote Services: SMB/Windows Admin Shares'}
                    </span>
                  </div>
                  <a
                    href={`https://attack.mitre.org/techniques/${(data.mitre?.id || 'T1021/002').replace('.', '/')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 font-medium hover:underline"
                  >
                    MITRE Framework
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-mono block">ATT&amp;CK Tactic</span>
                    <span className="text-slate-200 font-semibold">{data.mitre?.tactic || 'Lateral Movement'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-mono block">Evidence Classification</span>
                    <span className={`font-bold font-mono text-[11px] ${
                      data.mitre?.evidence_level === 'CONFIRMED_INTRUSION'
                        ? 'text-rose-400'
                        : data.mitre?.evidence_level === 'SUSPECTED_TECHNIQUE'
                        ? 'text-amber-400'
                        : 'text-sky-400'
                    }`}>
                      {data.mitre?.evidence_level === 'CONFIRMED_INTRUSION'
                        ? '● Confirmed Threat'
                        : data.mitre?.evidence_level === 'SUSPECTED_TECHNIQUE'
                        ? '▲ Suspected Technique'
                        : '○ Observed Behavior'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-mono block">Model Confidence</span>
                    <span className="text-emerald-400 font-mono font-bold">
                      {Math.round((data.mitre?.detection_confidence || 0.94) * 100)}%
                    </span>
                  </div>
                </div>

                {data.mitre?.evidence_justification && (
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80 text-[11px] text-slate-300 font-mono">
                    <span className="text-indigo-400 font-semibold">Evidence Basis: </span>
                    {data.mitre.evidence_justification}
                  </div>
                )}

                <p className="text-xs text-slate-300 leading-relaxed">
                  {data.mitre?.description}
                </p>
              </div>

              {/* Feature Attribution Weights (XAI) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                      Feature Contribution Percentages (Why ML Flagged This)
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Target: <span className="text-cyan-300 font-mono">{data.dst_ip}</span> from <span className="text-amber-300 font-mono">{data.src_ip}</span>
                  </span>
                </div>

                <div className="space-y-3 bg-slate-950/60 border border-slate-800 p-4 rounded-xl">
                  {data.xai?.feature_attributions?.map((attr, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200 font-semibold">{attr.feature}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400 font-mono">{attr.impact}</span>
                          <span className="font-mono font-bold text-indigo-400">{attr.weight_percent}%</span>
                        </div>
                      </div>
                      <div className="w-full bg-cyber-black h-2 rounded-full overflow-hidden border border-cyber-border">
                        <div 
                          className="bg-gradient-to-r from-emerald-600 via-cyber-neon to-cyber-neon-bright h-full rounded-full transition-all duration-500 shadow-neon-sm"
                          style={{ width: `${attr.weight_percent}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 font-mono">{attr.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3-Stage Pipeline Trace */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-cyber-neon" />
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                    Hybrid ML Inference Pipeline Trace
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {data.xai?.pipeline_stages?.map((stage, sIdx) => (
                    <div key={sIdx} className="p-3 rounded-xl bg-cyber-card border border-cyber-border space-y-1">
                      <div className="text-[10px] font-mono font-bold text-cyber-neon uppercase">
                        {stage.step}
                      </div>
                      <div className="text-xs font-semibold text-white font-mono">{stage.tool}</div>
                      <div className="text-[11px] text-slate-400 leading-tight font-mono">{stage.status}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Remediation & Active Defense */}
              <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-800/60 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs font-mono">
                  <AlertTriangle className="w-4 h-4" />
                  Analyst Remediation Directive
                </div>
                <p className="text-xs text-amber-200/90 leading-relaxed font-mono">
                  {data.mitre?.remediation || 'Enforce network segmentation, block lateral TCP 445/3389 ports, and monitor user token delegations.'}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer with 1-Click SOAR Quarantine */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400 font-mono">
            Attacker IP: <span className="text-white font-bold">{data?.src_ip || 'N/A'}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              Close
            </button>

            {data && data.src_ip && data.src_ip !== 'Unknown' && (
              <button
                onClick={handleQuarantine}
                disabled={isQuarantined || quarantining}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition shadow-lg ${
                  isQuarantined
                    ? 'bg-rose-950 text-rose-300 border border-rose-700 cursor-not-allowed'
                    : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30'
                }`}
              >
                {isQuarantined ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-rose-400" />
                    Host Quarantined (Isolated)
                  </>
                ) : quarantining ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Isolating via Firewall...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    1-Click Quarantine Host (SOAR)
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
