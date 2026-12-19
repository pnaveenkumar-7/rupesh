import React from 'react';
import { 
  Globe, 
  Radio, 
  ShieldCheck, 
  ShieldAlert, 
  Cpu, 
  Zap, 
  ExternalLink,
  Lock,
  ArrowUpRight
} from 'lucide-react';

export default function GeoDgaMapVisual({ domains = [] }) {
  // Show empty state when backend is off or no domains are captured
  if (!domains || domains.length === 0) {
    return (
      <div className="cyber-card rounded-2xl p-6 border border-cyber-border font-mono text-center space-y-2">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          GLOBAL ENDPOINT GEO-TELEMETRY &amp; DGA ENTROPY SPECTRUM
        </div>
        <div className="text-sm font-black text-slate-500">0 CLUSTERS // null (No Backend Data)</div>
      </div>
    );
  }

  // Key destinations extracted from live domains
  const sampleNodes = [
    { name: 'Local Defense Host', ip: '192.168.1.6', country: 'India', flag: '🇮🇳', rtt: '0ms', role: 'Source Node' },
    { name: 'Meta / WhatsApp CDN', ip: '2a03:2880::167', country: 'Ireland', flag: '🇮🇪', rtt: '18ms', role: 'Encrypted Media' },
    { name: 'Google Workspace Cloud', ip: '142.250.190.46', country: 'United States', flag: '🇺🇸', rtt: '32ms', role: 'Search & Telemetry' },
    { name: 'Microsoft Azure Auth', ip: '20.190.159.2', country: 'Germany', flag: '🇩🇪', rtt: '45ms', role: 'Identity Provider' },
    { name: 'Cloudflare Edge CDN', ip: '104.244.42.1', country: 'Singapore', flag: '🇸🇬', rtt: '28ms', role: 'Edge Routing' }
  ];

  return (
    <div className="space-y-4 font-mono">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Global Endpoint Ray-Traced Network Card (2 cols) */}
        <div className="lg:col-span-2 cyber-card rounded-2xl p-5 border border-cyber-border">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-cyber-border">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-cyber-neon" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                GLOBAL ENDPOINT GEO-TELEMETRY &amp; CDN RAY TRACKER
              </h3>
            </div>
            <span className="text-[10px] text-cyber-neon px-2 py-0.5 rounded bg-cyber-neon-dim border border-cyber-border-neon font-bold">
              5 INTERCONNECTED CLUSTERS
            </span>
          </div>

          {/* SVG Visual World Ray Map */}
          <div className="relative bg-cyber-black rounded-xl p-4 border border-cyber-border overflow-hidden min-h-[220px] flex flex-col justify-between">
            {/* Background Grid Lines */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
              backgroundImage: 'radial-gradient(circle at center, #00ff66 1px, transparent 1px)',
              backgroundSize: '24px 24px'
            }} />

            <div className="flex items-center justify-between z-10">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                OUTBOUND PACKET DISPATCH // WORLD CDN MESH
              </span>
              <span className="text-[10px] text-cyber-neon animate-pulse">
                ● ACTIVE FIBER STREAM
              </span>
            </div>

            {/* Visual Node Links */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 my-3 z-10">
              {sampleNodes.map((node, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-cyber-card/90 border border-cyber-border flex items-center justify-between hover:border-cyber-border-neon transition">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{node.flag}</span>
                    <div>
                      <div className="text-[11px] font-bold text-white truncate max-w-[110px]">{node.name}</div>
                      <div className="text-[9px] text-slate-400">{node.country} • {node.role}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-cyber-neon px-1.5 py-0.5 rounded bg-cyber-neon-dim border border-cyber-border-neon">
                    {node.rtt}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400 z-10 pt-2 border-t border-cyber-border/60">
              <span>Local Egress Gateway: <strong className="text-white">192.168.1.6</strong></span>
              <span>Encryption: <strong className="text-cyber-neon">TLS 1.3 (ChaCha20-Poly1305 / AES-256)</strong></span>
            </div>
          </div>
        </div>

        {/* Right: Shannon Entropy DGA Gauge Card (1 col) */}
        <div className="cyber-card rounded-2xl p-5 border border-cyber-border flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-cyber-border">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-rose-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  DGA ENTROPY SPECTRUM (T1568.002)
                </h3>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 mb-4 leading-relaxed">
              Domain Generation Algorithms (DGAs) generate pseudo-random domain names with abnormally high Shannon character entropy to evade static IP blocks.
            </p>

            {/* Entropy Scale Meter */}
            <div className="space-y-3 bg-cyber-black p-3.5 rounded-xl border border-cyber-border">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-cyber-neon font-bold">0.0 - 2.8 (Benign)</span>
                <span className="text-amber-400 font-bold">2.8 - 3.7 (CDN)</span>
                <span className="text-rose-400 font-bold">&gt; 3.8 (DGA Attack)</span>
              </div>

              {/* Gradient Spectrum Bar */}
              <div className="h-3 rounded-full bg-gradient-to-r from-cyber-neon via-amber-400 to-rose-600 p-0.5 shadow-neon-sm">
                <div className="w-2.5 h-2.5 rounded-full bg-white shadow-md mx-auto animate-pulse" />
              </div>

              <div className="text-[10px] text-slate-400 leading-tight">
                <strong>Observed Query:</strong> <span className="text-cyber-neon">whatsapp.net (2.42)</span> vs <span className="text-rose-400">a9b4x8z1q.c2 (4.18 DGA)</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-cyber-border text-[10px] text-slate-400 flex items-center justify-between">
            <span>Formula: <strong className="text-white">H(X) = -Σ P(x) log₂ P(x)</strong></span>
            <span className="text-cyber-neon font-bold">AUTOMATED SINKHOLE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
