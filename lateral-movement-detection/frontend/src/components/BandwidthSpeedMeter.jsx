import React from 'react';
import { ArrowDownRight, ArrowUpRight, HardDrive, Zap } from 'lucide-react';

export default function BandwidthSpeedMeter({ bandwidth }) {
  const downloadKbps = bandwidth?.download_kbps || 0;
  const uploadKbps = bandwidth?.upload_kbps || 0;
  const totalRecvMb = bandwidth?.total_recv_mb || 0;
  const totalSentMb = bandwidth?.total_sent_mb || 0;

  const formatSpeed = (kbps) => {
    if (kbps >= 1024) {
      return `${(kbps / 1024).toFixed(2)} MB/s`;
    }
    return `${kbps.toFixed(1)} KB/s`;
  };

  const formatTotal = (mb) => {
    if (mb >= 1024) {
      return `${(mb / 1024).toFixed(2)} GB`;
    }
    return `${mb.toFixed(1)} MB`;
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
      {/* Download Speed */}
      <div className="cyber-card rounded-xl p-3.5 flex items-center justify-between border border-cyber-border hover:border-cyber-border-neon transition">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyber-neon-dim text-cyber-neon border border-cyber-border-neon shadow-neon-sm">
            <ArrowDownRight className="w-4 h-4 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
              INGRESS (RX) SPEED
            </span>
            <div className="text-lg font-black text-cyber-neon font-mono tracking-tight">
              {formatSpeed(downloadKbps)}
            </div>
          </div>
        </div>
        <span className="text-[9px] px-2 py-0.5 rounded bg-cyber-neon-dim text-cyber-neon font-mono border border-cyber-border-neon font-bold">
          INBOUND
        </span>
      </div>

      {/* Upload Speed */}
      <div className="cyber-card rounded-xl p-3.5 flex items-center justify-between border border-cyber-border hover:border-cyber-border-neon transition">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-950/60 text-cyan-400 border border-cyan-800/60">
            <ArrowUpRight className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
              EGRESS (TX) SPEED
            </span>
            <div className="text-lg font-black text-cyan-400 font-mono tracking-tight">
              {formatSpeed(uploadKbps)}
            </div>
          </div>
        </div>
        <span className="text-[9px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 font-mono border border-cyan-800 font-bold">
          OUTBOUND
        </span>
      </div>

      {/* Total Data Ingested */}
      <div className="cyber-card rounded-xl p-3.5 flex items-center justify-between border border-cyber-border hover:border-cyber-border-neon transition">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyber-card text-slate-300 border border-cyber-border">
            <HardDrive className="w-4 h-4 text-cyber-neon" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
              TOTAL RECEIVED DATA
            </span>
            <div className="text-lg font-bold text-slate-200 font-mono tracking-tight">
              {formatTotal(totalRecvMb)}
            </div>
          </div>
        </div>
        <span className="text-[9px] px-2 py-0.5 rounded bg-cyber-card text-slate-400 font-mono border border-cyber-border">
          CUMULATIVE
        </span>
      </div>

      {/* Total Data Sent */}
      <div className="cyber-card rounded-xl p-3.5 flex items-center justify-between border border-cyber-border hover:border-cyber-border-neon transition">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyber-card text-slate-300 border border-cyber-border">
            <Zap className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
              TOTAL TRANSMITTED DATA
            </span>
            <div className="text-lg font-bold text-slate-200 font-mono tracking-tight">
              {formatTotal(totalSentMb)}
            </div>
          </div>
        </div>
        <span className="text-[9px] px-2 py-0.5 rounded bg-cyber-card text-slate-400 font-mono border border-cyber-border">
          SESSION
        </span>
      </div>
    </div>
  );
}
