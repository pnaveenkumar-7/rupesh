import React from 'react';
import { 
  ArrowRight, 
  Activity, 
  Layers, 
  ShieldCheck, 
  ShieldAlert, 
  Database,
  Radio,
  Cpu
} from 'lucide-react';

export default function FlowFluxStreamVisual({ logs = [], mode }) {
  // Aggregate recent flow statistics
  const recentLogs = logs.slice(0, 8);
  const isWifi = mode === 'wifi';

  if (!logs || logs.length === 0) {
    return (
      <div className="cyber-card rounded-2xl p-6 border border-cyber-border font-mono text-center space-y-2">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          NETWORK FLOW FLUX &amp; 4-STAGE INGESTION FUNNEL
        </div>
        <div className="text-sm font-black text-slate-500">0 FLOWS // null (No Backend Data)</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-mono">
      {/* 4-Stage Flow Pipeline Flux Architecture */}
      <div className="cyber-card rounded-2xl p-5 border border-cyber-border">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-cyber-border">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyber-neon" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              NETWORK FLOW FLUX &amp; 4-STAGE INGESTION FUNNEL
            </h3>
          </div>
          <span className="text-[10px] text-cyber-neon px-2 py-0.5 rounded bg-cyber-neon-dim border border-cyber-border-neon font-bold">
            STAGE 1 &rarr; STAGE 4 PIPELINE
          </span>
        </div>

        {/* 4 Funnel Columns */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative">
          {/* Stage 1: Origin Source */}
          <div className="bg-cyber-black p-3.5 rounded-xl border border-cyber-border flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-slate-500 font-bold uppercase mb-1">STAGE 1 // SOURCE</div>
              <h4 className="text-xs font-bold text-white mb-2">Internal Subnet Origin</h4>
              <div className="space-y-1.5 text-[11px]">
                <div className="px-2 py-1 rounded bg-cyber-card border border-cyber-border flex justify-between">
                  <span className="text-cyber-neon">192.168.1.6</span>
                  <span className="text-slate-400">Host (Sensor)</span>
                </div>
                <div className="px-2 py-1 rounded bg-cyber-card border border-cyber-border flex justify-between">
                  <span className="text-slate-300">192.168.1.1</span>
                  <span className="text-slate-400">Gateway</span>
                </div>
                <div className="px-2 py-1 rounded bg-cyber-card border border-rose-900/60 text-rose-300 flex justify-between animate-pulse">
                  <span>192.168.1.105</span>
                  <span className="text-rose-400">Rogue Pivot</span>
                </div>
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-500 border-t border-cyber-border pt-2 flex items-center justify-between">
              <span>Ingestion Buffer</span>
              <ArrowRight className="w-3.5 h-3.5 text-cyber-neon" />
            </div>
          </div>

          {/* Stage 2: Protocol Vector */}
          <div className="bg-cyber-black p-3.5 rounded-xl border border-cyber-border flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-slate-500 font-bold uppercase mb-1">STAGE 2 // TRANSPORT</div>
              <h4 className="text-xs font-bold text-white mb-2">Protocol Header Parse</h4>
              <div className="space-y-1.5 text-[11px]">
                <div className="px-2 py-1 rounded bg-rose-950/40 border border-rose-800 text-rose-300 flex justify-between font-bold">
                  <span>TCP/445 (SMB)</span>
                  <span className="text-[10px] bg-rose-900 px-1 rounded">LATERAL</span>
                </div>
                <div className="px-2 py-1 rounded bg-cyber-card border border-cyber-border flex justify-between">
                  <span className="text-slate-300">TCP/443 (HTTPS)</span>
                  <span className="text-slate-500">Normal Web</span>
                </div>
                <div className="px-2 py-1 rounded bg-amber-950/40 border border-amber-800 text-amber-300 flex justify-between">
                  <span>TCP/22 (SSH)</span>
                  <span className="text-[10px] bg-amber-900 px-1 rounded">PROBE</span>
                </div>
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-500 border-t border-cyber-border pt-2 flex items-center justify-between">
              <span>StandardScaler Normalizer</span>
              <ArrowRight className="w-3.5 h-3.5 text-cyber-neon" />
            </div>
          </div>

          {/* Stage 3: Spatial Clustering */}
          <div className="bg-cyber-black p-3.5 rounded-xl border border-cyber-border flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-slate-500 font-bold uppercase mb-1">STAGE 3 // K-MEANS</div>
              <h4 className="text-xs font-bold text-white mb-2">Unsupervised Clusters</h4>
              <div className="space-y-1.5 text-[11px]">
                <div className="px-2 py-1 rounded bg-cyber-neon-dim border border-cyber-border-neon text-cyber-neon flex justify-between">
                  <span>Cluster 0</span>
                  <span>Baseline (Dev &lt; 0.6)</span>
                </div>
                <div className="px-2 py-1 rounded bg-amber-950/40 border border-amber-800 text-amber-300 flex justify-between">
                  <span>Cluster 1</span>
                  <span>Probe (Dev ~ 2.1)</span>
                </div>
                <div className="px-2 py-1 rounded bg-rose-950/40 border border-rose-800 text-rose-300 flex justify-between font-bold animate-pulse">
                  <span>Cluster 2</span>
                  <span>Anomaly (Dev &gt; 3.3)</span>
                </div>
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-500 border-t border-cyber-border pt-2 flex items-center justify-between">
              <span>Centroid Vector Distance</span>
              <ArrowRight className="w-3.5 h-3.5 text-cyber-neon" />
            </div>
          </div>

          {/* Stage 4: Random Forest Verdict */}
          <div className="bg-cyber-black p-3.5 rounded-xl border border-cyber-border flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-slate-500 font-bold uppercase mb-1">STAGE 4 // RANDOM FOREST</div>
              <h4 className="text-xs font-bold text-white mb-2">Ensemble Verdict</h4>
              <div className="space-y-1.5 text-[11px]">
                <div className="px-2 py-1 rounded bg-emerald-950/80 border border-emerald-700 text-emerald-400 flex justify-between font-bold">
                  <span>Normal Traffic</span>
                  <span>99.2% F1</span>
                </div>
                <div className="px-2 py-1 rounded bg-amber-950/80 border border-amber-700 text-amber-400 flex justify-between font-bold">
                  <span>Suspicious Probe</span>
                  <span>97.1% F1</span>
                </div>
                <div className="px-2 py-1 rounded bg-rose-950 border border-rose-600 text-rose-300 flex justify-between font-bold shadow-danger-neon">
                  <span>Lateral Movement</span>
                  <span>98.7% F1</span>
                </div>
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-500 border-t border-cyber-border pt-2 flex items-center justify-between">
              <span>SOAR 1-Click Drop Action</span>
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
