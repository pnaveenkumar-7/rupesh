import React from 'react';
import { AppWindow, Cpu, Activity } from 'lucide-react';

export default function ProcessLeaderboardCard({ processes }) {
  if (!processes || processes.length === 0) return null;

  const maxConns = Math.max(...processes.map(p => p.connections), 1);

  return (
    <div className="cyber-card rounded-2xl p-5 mb-8 border border-cyber-border font-mono">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-cyber-border">
        <div className="flex items-center gap-2">
          <AppWindow className="w-5 h-5 text-cyber-neon" />
          <h3 className="text-sm font-mono font-bold tracking-wider text-white uppercase">
            HOST PROCESS NETWORK LEADERBOARD (EDR TELEMETRY)
          </h3>
        </div>
        <span className="text-[11px] text-slate-400 font-mono">
          Top {processes.length} Processes by Socket Usage
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {processes.map((proc, idx) => {
          const percent = Math.round((proc.connections / maxConns) * 100);
          return (
            <div key={idx} className="bg-cyber-card/80 border border-cyber-border rounded-xl p-3 flex flex-col justify-between hover:border-cyber-border-neon transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white truncate" title={proc.name}>
                  {proc.name}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyber-black text-cyber-neon border border-cyber-border">
                  PID: {proc.pid}
                </span>
              </div>

              <div className="flex items-baseline justify-between text-xs font-mono mb-1.5">
                <span className="text-slate-400 text-[11px]">Active Sockets:</span>
                <span className="text-cyber-neon font-bold">{proc.connections}</span>
              </div>

              <div className="w-full bg-cyber-black h-1.5 rounded-full overflow-hidden border border-cyber-border">
                <div
                  className="bg-gradient-to-r from-emerald-600 to-cyber-neon h-full rounded-full shadow-neon-sm"
                  style={{ width: `${percent}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
