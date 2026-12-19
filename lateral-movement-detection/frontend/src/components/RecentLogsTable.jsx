import React from 'react';
import { Database, ArrowRight, Wifi, Cpu } from 'lucide-react';

export default function RecentLogsTable({ logs, mode }) {
  const isWifi = mode === 'wifi';

  return (
    <div className="cyber-card rounded-2xl overflow-hidden border border-cyber-border">
      <div className="p-5 border-b border-cyber-border flex items-center justify-between bg-cyber-darker/60">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-cyber-neon" />
          <h2 className="text-sm font-mono font-bold tracking-wider text-white uppercase">
            RECENT NETWORK FLOW TELEMETRY
          </h2>
          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
            isWifi 
              ? 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon' 
              : 'bg-indigo-950 text-indigo-300 border-indigo-700'
          }`}>
            {isWifi ? 'LIVE WI-FI STREAM' : 'SIMULATION STREAM'}
          </span>
        </div>
        <span className="text-[11px] text-slate-400 font-mono">
          Last {logs.length} Flow Records
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono">
          <thead className="bg-cyber-card/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-cyber-border">
            <tr>
              <th className="py-3 px-4">LOG ID</th>
              <th className="py-3 px-4">SOURCE</th>
              <th className="py-3 px-4">SOURCE IP</th>
              <th className="py-3 px-4">DESTINATION IP</th>
              <th className="py-3 px-4">PROTOCOL</th>
              <th className="py-3 px-4">DURATION</th>
              <th className="py-3 px-4">BYTES SENT</th>
              <th className="py-3 px-4">CLUSTER</th>
              <th className="py-3 px-4">ML VERDICT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cyber-border/60">
            {logs.length === 0 ? (
              <tr>
                <td colSpan="9" className="py-8 text-center text-slate-500 font-mono">
                  {isWifi 
                    ? 'Capturing live laptop Wi-Fi flows... Browse any website to generate active flows.'
                    : 'No telemetry records found. Start the test flow simulator.'}
                </td>
              </tr>
            ) : (
              logs.map(log => {
                let badgeClass = 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon';
                if (log.prediction === 'Lateral Movement') {
                  badgeClass = 'bg-rose-950/80 text-rose-300 border-rose-600 animate-pulse font-bold';
                } else if (log.prediction === 'Suspicious') {
                  badgeClass = 'bg-amber-950/80 text-amber-300 border-amber-700';
                }

                const isLogWifi = log.source_type === 'wifi';

                return (
                  <tr key={log.id} className="hover:bg-cyber-card/40 transition">
                    <td className="py-2.5 px-4 text-slate-400 font-bold">
                      #{log.id}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                        isLogWifi 
                          ? 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon' 
                          : 'bg-indigo-950/60 text-indigo-300 border-indigo-800'
                      }`}>
                        {isLogWifi ? <Wifi className="w-2.5 h-2.5" /> : <Cpu className="w-2.5 h-2.5" />}
                        {isLogWifi ? 'WI-FI' : 'SIM'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-cyber-neon font-bold whitespace-nowrap">
                      {log.src_ip}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                        <span>{log.dst_ip}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-300 whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded bg-cyber-card border border-cyber-border text-slate-300 text-[10px]">
                        {log.protocol}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">
                      {typeof log.duration === 'number' ? log.duration.toFixed(2) : log.duration}s
                    </td>
                    <td className="py-2.5 px-4 text-slate-300">
                      {log.bytes_sent?.toLocaleString()} B
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-cyber-card border border-cyber-border text-slate-300 text-[10px]">
                        Cluster #{log.cluster_id !== undefined ? log.cluster_id : 0}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] border ${badgeClass}`}>
                        {log.prediction}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
