import React, { useState } from 'react';
import { X, Play, ShieldAlert, CheckCircle, AlertCircle } from 'lucide-react';
import { predictSingleLog } from '../services/api';

export default function QuickSimulateModal({ isOpen, onClose, onSuccess, activeMode = 'simulation' }) {
  const [scenario, setScenario] = useState('lateral');
  const [targetStream, setTargetStream] = useState(activeMode === 'wifi' ? 'wifi' : 'simulation');
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  if (!isOpen) return null;

  const scenarios = {
    lateral: {
      name: 'Lateral Movement (SMB / PsExec Pivot)',
      src_ip: '192.168.1.105',
      dst_ip: '192.168.1.5',
      proto: 'tcp',
      service: 'smb',
      state: 'CON',
      duration: 18.4,
      src_bytes: 28500,
      dst_bytes: 42000,
      src_pkts: 180,
      dst_pkts: 240,
      expected: 'High Risk - Lateral Movement (Cluster 2)'
    },
    rdp: {
      name: 'Lateral Movement (Remote Desktop Hijack)',
      src_ip: '192.168.1.105',
      dst_ip: '10.0.1.10',
      proto: 'tcp',
      service: 'rdp',
      state: 'CON',
      duration: 35.2,
      src_bytes: 34000,
      dst_bytes: 62000,
      src_pkts: 250,
      dst_pkts: 380,
      expected: 'High Risk - Lateral Movement (Cluster 2)'
    },
    scan: {
      name: 'Suspicious Reconnaissance Scan',
      src_ip: '192.168.1.188',
      dst_ip: '192.168.1.20',
      proto: 'tcp',
      service: 'ssh',
      state: 'REQ',
      duration: 0.08,
      src_bytes: 74,
      dst_bytes: 0,
      src_pkts: 2,
      dst_pkts: 0,
      expected: 'Medium Risk - Suspicious Probe (Cluster 1)'
    },
    normal: {
      name: 'Benign Corporate HTTPS Flow',
      src_ip: '192.168.1.42',
      dst_ip: '142.250.190.46',
      proto: 'tcp',
      service: 'https',
      state: 'CON',
      duration: 1.25,
      src_bytes: 840,
      dst_bytes: 3200,
      src_pkts: 8,
      dst_pkts: 14,
      expected: 'Low Risk - Normal Baseline (Cluster 0)'
    }
  };

  const handleSimulate = async () => {
    const payload = scenarios[scenario];
    setLoading(true);
    setLastResult(null);

    try {
      const res = await predictSingleLog({
        src_ip: payload.src_ip,
        dst_ip: payload.dst_ip,
        proto: payload.proto,
        service: payload.service,
        state: payload.state,
        duration: payload.duration,
        src_bytes: payload.src_bytes,
        dst_bytes: payload.dst_bytes,
        src_pkts: payload.src_pkts,
        dst_pkts: payload.dst_pkts,
        source_type: targetStream
      });
      setLastResult(res);
      onSuccess();
    } catch (err) {
      alert('Error streaming log: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const currentPayload = scenarios[scenario];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-black/80 backdrop-blur-md">
      <div className="cyber-card rounded-2xl w-full max-w-lg p-6 shadow-neon border border-cyber-border relative font-mono">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-cyber-neon-dim text-cyber-neon border border-cyber-border-neon shadow-neon-sm">
            <Play className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">LIVE ATTACK FLOW SIMULATOR</h3>
            <p className="text-[11px] text-slate-400">Transmit real-time feature vectors directly into ML inference pipeline</p>
          </div>
        </div>

        {/* Telemetry Stream Selector */}
        <div className="mb-4 bg-cyber-black/90 p-2 rounded-xl border border-cyber-border flex items-center justify-between">
          <span className="text-[11px] text-slate-300 font-semibold pl-2">TARGET STREAM:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTargetStream('simulation')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                targetStream === 'simulation'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Simulation Stream
            </button>
            <button
              type="button"
              onClick={() => setTargetStream('wifi')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                targetStream === 'wifi'
                  ? 'bg-cyber-neon text-cyber-black font-bold shadow-neon-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Live Wi-Fi Stream
            </button>
          </div>
        </div>

        {/* Scenario Select */}
        <div className="mb-4">
          <label className="text-[11px] font-bold text-slate-400 block mb-2 uppercase">
            SELECT ATTACK VECTOR SCENARIO:
          </label>
          <div className="grid grid-cols-1 gap-2">
            {Object.entries(scenarios).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() => setScenario(key)}
                className={`p-3 rounded-xl border text-left transition flex items-center justify-between text-xs ${
                  scenario === key
                    ? 'border-cyber-border-neon bg-cyber-neon-dim text-white font-bold shadow-neon-sm'
                    : 'border-cyber-border bg-cyber-card/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="font-bold text-white">{item.name}</div>
                  <div className="text-[10px] text-cyber-neon font-mono mt-0.5">
                    {item.src_ip} &rarr; {item.dst_ip} ({item.proto.toUpperCase()}/{item.service.toUpperCase()})
                  </div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold border ${
                  key === 'lateral' || key === 'rdp' 
                    ? 'bg-rose-950 text-rose-300 border-rose-800' 
                    : key === 'scan' 
                    ? 'bg-amber-950 text-amber-300 border-amber-800' 
                    : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                }`}>
                  {key === 'lateral' || key === 'rdp' ? 'CRITICAL' : key === 'scan' ? 'WARNING' : 'BENIGN'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Payload preview */}
        <div className="bg-cyber-black/90 rounded-xl p-3 border border-cyber-border text-[11px] text-slate-300 mb-4 font-mono">
          <div className="flex justify-between text-slate-500 border-b border-cyber-border pb-1 mb-1 text-[10px]">
            <span>FEATURE VECTOR</span>
            <span className="text-cyber-neon">{currentPayload.expected}</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
            <div>Src: <span className="text-white">{currentPayload.src_ip}</span></div>
            <div>Dst: <span className="text-white">{currentPayload.dst_ip}</span></div>
            <div>Proto: <span className="text-white">{currentPayload.proto}/{currentPayload.service}</span></div>
            <div>Duration: <span className="text-white">{currentPayload.duration}s</span></div>
            <div>Sent: <span className="text-white">{currentPayload.src_bytes} B</span></div>
            <div>Rcvd: <span className="text-white">{currentPayload.dst_bytes} B</span></div>
          </div>
        </div>

        {/* Result banner */}
        {lastResult && (
          <div className={`p-3 rounded-xl border text-xs mb-4 flex items-start gap-2 font-mono ${
            lastResult.risk_level === 'High Risk'
              ? 'bg-rose-950/80 border-rose-600 text-rose-200 shadow-danger-neon'
              : lastResult.risk_level === 'Medium Risk'
              ? 'bg-amber-950/80 border-amber-600 text-amber-200'
              : 'bg-emerald-950/80 border-emerald-600 text-emerald-200 shadow-neon-sm'
          }`}>
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">
                PREDICTION: {lastResult.prediction} ({lastResult.risk_level})
              </div>
              <div className="text-[11px] opacity-90 mt-0.5">
                Assigned to Cluster #{lastResult.cluster_id} (Centroid Dev: {lastResult.cluster_distance})
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 font-mono">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-cyber-card hover:bg-cyber-cardHover text-slate-300 text-xs font-bold transition border border-cyber-border"
          >
            Close
          </button>
          <button
            onClick={handleSimulate}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyber-neon hover:from-emerald-500 hover:to-cyber-neon-bright text-cyber-black text-xs font-bold shadow-neon transition flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {loading ? 'Transmitting Flow...' : 'Send Flow to ML Model'}
          </button>
        </div>
      </div>
    </div>
  );
}
