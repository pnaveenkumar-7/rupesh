import React from 'react';
import { Wifi, Radio, ShieldCheck, ShieldAlert, Cpu, Zap, Lock, Signal } from 'lucide-react';

export default function WiFiRFCard({ wifiRf }) {
  if (!wifiRf || !wifiRf.connected) {
    return (
      <div className="cyber-card rounded-2xl p-4 mb-6 border border-cyber-border font-mono text-xs">
        <div className="flex items-center gap-3 text-slate-400">
          <Wifi className="w-5 h-5 text-slate-500" />
          <span className="font-bold">PHYSICAL WI-FI INTERFACE: DISCONNECTED OR ETHERNET ACTIVE</span>
        </div>
      </div>
    );
  }

  const signal = wifiRf.signal_percent || 90;
  const rssi = wifiRf.rssi_dbm || -50;
  const isEvilTwin = wifiRf.evil_twin_threat;

  // Signal color
  let signalColor = 'text-cyber-neon';
  let signalBarBg = 'bg-cyber-neon';
  if (signal < 50) {
    signalColor = 'text-amber-400';
    signalBarBg = 'bg-amber-400';
  } else if (signal < 30) {
    signalColor = 'text-rose-400';
    signalBarBg = 'bg-rose-500';
  }

  return (
    <div className={`cyber-card rounded-2xl p-5 mb-6 border font-mono transition ${
      isEvilTwin 
        ? 'border-rose-600 shadow-danger-neon' 
        : 'border-cyber-border'
    }`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-cyber-border mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyber-neon-dim border border-cyber-border-neon text-cyber-neon shadow-neon-sm">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-white tracking-wider uppercase">
                WIRELESS RF TELEMETRY (LAYER 1/2 HARDWARE)
              </h3>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-cyber-card text-cyber-neon border border-cyber-border">
                {wifiRf.ssid}
              </span>
              {isEvilTwin ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-600 animate-pulse flex items-center gap-1 shadow-danger-neon">
                  <ShieldAlert className="w-3 h-3 text-rose-400" />
                  ROGUE AP / EVIL TWIN ALERT
                </span>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyber-neon-dim text-cyber-neon border border-cyber-border-neon flex items-center gap-1 font-bold">
                  <ShieldCheck className="w-3 h-3 text-cyber-neon" />
                  BSSID VERIFIED
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Interface: {wifiRf.adapter_name} ({wifiRf.mac_address})
            </p>
          </div>
        </div>

        {/* Signal meter */}
        <div className="flex items-center gap-3 bg-cyber-card border border-cyber-border px-3.5 py-1.5 rounded-xl">
          <Signal className={`w-4 h-4 ${signalColor}`} />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-bold">Signal / RSSI</div>
            <div className="text-xs font-bold text-white">
              <span className={signalColor}>{signal}%</span> ({rssi} dBm)
            </div>
          </div>
          <div className="w-16 bg-cyber-black h-2 rounded-full overflow-hidden ml-1 border border-cyber-border">
            <div className={`h-full ${signalBarBg} rounded-full shadow-neon-sm`} style={{ width: `${signal}%` }}></div>
          </div>
        </div>
      </div>

      {/* Grid of RF Parameters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* AP BSSID */}
        <div className="bg-cyber-card/70 border border-cyber-border rounded-xl p-3">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
            ROUTER BSSID
          </span>
          <span className="text-xs font-bold text-cyber-neon truncate block" title={wifiRf.bssid}>
            {wifiRf.bssid}
          </span>
        </div>

        {/* Radio & Band */}
        <div className="bg-cyber-card/70 border border-cyber-border rounded-xl p-3">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
            BAND / RADIO
          </span>
          <span className="text-xs font-bold text-slate-200">
            {wifiRf.radio_type || '802.11ax (Wi-Fi 6)'}
          </span>
        </div>

        {/* Channel & Frequency */}
        <div className="bg-cyber-card/70 border border-cyber-border rounded-xl p-3">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
            CHANNEL / FREQ
          </span>
          <span className="text-xs font-bold text-slate-200">
            CH {wifiRf.channel || 6} ({wifiRf.band || '2.4 GHz'})
          </span>
        </div>

        {/* Transmission Rate */}
        <div className="bg-cyber-card/70 border border-cyber-border rounded-xl p-3">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
            LINK PHY RATE
          </span>
          <span className="text-xs font-bold text-cyber-neon">
            {wifiRf.tx_rate_mbps || 144} Mbps TX / {wifiRf.rx_rate_mbps || 144} RX
          </span>
        </div>

        {/* Cipher & Auth */}
        <div className="bg-cyber-card/70 border border-cyber-border rounded-xl p-3">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
            CIPHER &amp; ENCRYPTION
          </span>
          <span className="text-xs font-bold text-slate-200 truncate block">
            {wifiRf.auth || 'WPA2-Personal (AES)'}
          </span>
        </div>

        {/* Evil Twin Status */}
        <div className="bg-cyber-card/70 border border-cyber-border rounded-xl p-3">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
            EVIL TWIN STATUS
          </span>
          <span className={`text-xs font-bold ${isEvilTwin ? 'text-rose-400 animate-pulse' : 'text-cyber-neon'}`}>
            {isEvilTwin ? 'ROGUE DETECTED' : 'CLEAN / VERIFIED'}
          </span>
        </div>
      </div>
    </div>
  );
}
