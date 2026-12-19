import React, { useState } from 'react';
import { Trash2, AlertTriangle, X, CheckCircle, RefreshCw, ShieldOff, Database, Activity } from 'lucide-react';

export default function ClearDataModal({
  isOpen,
  onClose,
  onConfirmClear,
  activeMode
}) {
  const [scope, setScope] = useState('all'); // 'all' or 'current'
  const [isClearing, setIsClearing] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  if (!isOpen) return null;

  const handleExecuteClear = async () => {
    setIsClearing(true);
    try {
      const modeParam = scope === 'current' ? activeMode : null;
      await onConfirmClear(modeParam);
      setSuccessMessage('Data cleared successfully! System has started fresh.');
      setTimeout(() => {
        setSuccessMessage(null);
        setIsClearing(false);
        onClose();
      }, 1200);
    } catch (err) {
      console.error('Error clearing telemetry data:', err);
      setIsClearing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-cyber-black border border-rose-900/60 rounded-2xl shadow-2xl shadow-rose-950/40 p-6 overflow-hidden">
        {/* Glow ambient background */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-cyber-neon/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-cyber-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-400">
              <Trash2 className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-mono font-bold tracking-wider text-rose-400 uppercase">
                CLEAR DATA // START FRESH
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                Purge historical telemetry & reset telemetry state
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isClearing}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-cyber-card transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success Feedback Screen */}
        {successMessage ? (
          <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
            <CheckCircle className="w-12 h-12 text-cyber-neon animate-bounce" />
            <p className="text-sm font-mono font-bold text-cyber-neon">{successMessage}</p>
            <span className="text-xs font-mono text-slate-400">Reinitializing dashboard sensors...</span>
          </div>
        ) : (
          <div className="py-4 space-y-4">
            {/* Warning Callout */}
            <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-900/50 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs font-mono text-slate-300 space-y-1">
                <span className="font-bold text-rose-300">Action cannot be undone:</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  This will purge all ingested network flows, AI classification records, MITRE ATT&CK incident alerts, and release any active host firewalls.
                </p>
              </div>
            </div>

            {/* What gets cleared checklist */}
            <div className="p-3 rounded-xl bg-cyber-card/60 border border-cyber-border space-y-2 text-xs font-mono">
              <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Target Cleanup Scope:</div>
              <div className="flex items-center gap-2 text-slate-300">
                <Database className="w-3.5 h-3.5 text-cyber-neon" />
                <span>All Network Flow Ingestion Logs</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Activity className="w-3.5 h-3.5 text-rose-400" />
                <span>All Security & MITRE Incident Alerts</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <ShieldOff className="w-3.5 h-3.5 text-amber-400" />
                <span>All Quarantined Hosts (Restore Connectivity)</span>
              </div>
            </div>

            {/* Scope Selection */}
            <div className="space-y-2 pt-1 font-mono text-xs">
              <label className="text-slate-400 text-[11px] block">SELECT PURGE SCOPE:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    scope === 'all'
                      ? 'bg-rose-950/60 border-rose-600 text-white shadow-neon-sm'
                      : 'bg-cyber-card border-cyber-border text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="font-bold text-xs">ALL TELEMETRY</div>
                  <div className="text-[10px] text-slate-400">Wipe all DB & memory</div>
                </button>

                <button
                  type="button"
                  onClick={() => setScope('current')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    scope === 'current'
                      ? 'bg-cyber-neon-dim border-cyber-border-neon text-cyber-neon shadow-neon-sm'
                      : 'bg-cyber-card border-cyber-border text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="font-bold text-xs uppercase">{activeMode} ONLY</div>
                  <div className="text-[10px] text-slate-400">Keep other stream</div>
                </button>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-cyber-border">
              <button
                type="button"
                onClick={onClose}
                disabled={isClearing}
                className="px-4 py-2 rounded-xl bg-cyber-card hover:bg-cyber-cardHover border border-cyber-border text-slate-300 text-xs font-mono transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteClear}
                disabled={isClearing}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-rose-700 via-rose-600 to-rose-500 hover:from-rose-600 hover:to-rose-400 text-white text-xs font-mono font-bold shadow-lg shadow-rose-950/60 transition disabled:opacity-50"
              >
                {isClearing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Purging Telemetry...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm & Start Fresh</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
