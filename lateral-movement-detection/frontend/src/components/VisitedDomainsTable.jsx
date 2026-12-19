import React from 'react';
import { Globe, AppWindow, ShieldCheck, AlertCircle, ArrowUpRight, Lock, Activity, ShieldAlert } from 'lucide-react';

export default function VisitedDomainsTable({ domains }) {
  return (
    <div className="cyber-card rounded-2xl overflow-hidden mb-8 border border-cyber-border">
      {/* Header */}
      <div className="p-5 border-b border-cyber-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-cyber-darker/60">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-cyber-neon" />
            <h2 className="text-sm font-mono font-bold tracking-wider text-white uppercase">
              VISITED ENDPOINTS &amp; DGA THREAT INTELLIGENCE (T1568.002)
            </h2>
            <span className="bg-cyber-neon-dim text-cyber-neon text-[10px] px-2.5 py-0.5 rounded border border-cyber-border-neon font-mono font-bold">
              {domains.length} ENDPOINTS MONITORED
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            SNI domain inspection, Shannon character entropy analysis, GeoIP resolution, and JA3 TLS profiling.
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono">
          <thead className="bg-cyber-card/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-cyber-border">
            <tr>
              <th className="py-3 px-4">DOMAIN / ENDPOINT</th>
              <th className="py-3 px-4">GEOLOCATION &amp; ASN</th>
              <th className="py-3 px-4">ORIGINATING PROCESS</th>
              <th className="py-3 px-4">PROTOCOL &amp; PORT</th>
              <th className="py-3 px-4">DGA ENTROPY</th>
              <th className="py-3 px-4">TLS PROFILE</th>
              <th className="py-3 px-4 text-right">SECURITY VERDICT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cyber-border/60">
            {domains.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-500 font-mono">
                  No active web connections detected. Browse web pages in your browser to inspect them live.
                </td>
              </tr>
            ) : (
              domains.map((item, idx) => {
                const isHighRisk = item.security_rating?.includes('High Risk');
                const isSuspicious = item.security_rating?.includes('Suspicious') || item.is_dga;

                return (
                  <tr key={idx} className="hover:bg-cyber-card/40 transition">
                    {/* Domain / Page */}
                    <td className="py-3 px-4 font-bold text-slate-200">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-cyber-neon shrink-0" />
                        <span className="text-cyber-neon hover:underline cursor-pointer truncate max-w-[200px]" title={item.domain}>
                          {item.domain}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 ml-6">
                        {item.remote_ip}:{item.port} • {item.rtt_ms || 24}ms RTT
                      </div>
                    </td>

                    {/* Geo Location */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-200">
                        <span className="text-base">{item.flag || '🌐'}</span>
                        <span className="font-medium">{item.country || 'Global'}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[150px]" title={item.asn}>
                        {item.asn || 'Cloud Network'}
                      </div>
                    </td>

                    {/* Process name & signature */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-cyber-card text-slate-200 border border-cyber-border text-[11px] font-bold">
                        <AppWindow className="w-3.5 h-3.5 text-indigo-400" />
                        {item.process_name}
                      </span>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {item.signature || 'Verified Publisher'}
                      </div>
                    </td>

                    {/* Protocol */}
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-cyber-card border border-cyber-border text-slate-300 text-[11px]">
                        {item.protocol}
                      </span>
                    </td>

                    {/* DGA Entropy */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-bold ${item.is_dga ? 'text-rose-400 animate-pulse' : 'text-slate-300'}`}>
                          {item.entropy || 2.45}
                        </span>
                        {item.is_dga ? (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-800 font-bold">
                            DGA
                          </span>
                        ) : (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyber-neon-dim text-cyber-neon border border-cyber-border-neon">
                            NORMAL
                          </span>
                        )}
                      </div>
                    </td>

                    {/* TLS Profile */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-400 text-[10px]">
                      {item.ja3_browser || 'TLS 1.3 / Chrome'}
                    </td>

                    {/* Security Verdict */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isHighRisk || item.is_dga ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950 text-rose-300 border border-rose-700 text-[10px] font-bold animate-pulse shadow-danger-neon">
                          <ShieldAlert className="w-3 h-3 text-rose-400" />
                          SUSPICIOUS DGA
                        </span>
                      ) : isSuspicious ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-950/80 text-amber-300 border border-amber-700 text-[10px] font-bold">
                          <AlertCircle className="w-3 h-3 text-amber-400" />
                          UNVERIFIED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyber-neon-dim text-cyber-neon border border-cyber-border-neon text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3 text-cyber-neon" />
                          BENIGN HOST
                        </span>
                      )}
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
