import React, { useState } from 'react';
import { 
  Laptop, 
  Smartphone, 
  Router, 
  Server, 
  ShieldAlert, 
  Lock, 
  Activity, 
  Cpu, 
  Radio, 
  Zap,
  CheckCircle2
} from 'lucide-react';

export default function SubnetMeshVisual({ devices = [] }) {
  const [selectedDevice, setSelectedDevice] = useState(devices[0] || null);

  const getDeviceIcon = (role = '') => {
    const r = String(role || '').toLowerCase();
    if (r.includes('gateway') || r.includes('router')) return <Router className="w-5 h-5 text-cyan-400" />;
    if (r.includes('server') || r.includes('directory')) return <Server className="w-5 h-5 text-indigo-400" />;
    if (r.includes('phone') || r.includes('mobile') || r.includes('smartphone')) return <Smartphone className="w-5 h-5 text-cyber-neon" />;
    if (r.includes('compromised') || r.includes('rogue')) return <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />;
    return <Laptop className="w-5 h-5 text-slate-300" />;
  };

  return (
    <div className="space-y-4 font-mono">
      {/* Subnet Device Constellation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {devices.map((dev, idx) => {
          const isSelected = selectedDevice?.ip === dev.ip;
          const isGateway = dev.role?.includes('Gateway') || dev.ip.endsWith('.1');
          const isHost = dev.role?.includes('Host Station') || dev.device_name?.includes('This Laptop');
          const ports = dev.open_ports || dev.ports || [];

          return (
            <div
              key={idx}
              onClick={() => setSelectedDevice(dev)}
              className={`cyber-card rounded-xl p-4 border cursor-pointer transition relative overflow-hidden group ${
                isSelected
                  ? 'border-cyber-border-neon bg-cyber-neon-dim/40 shadow-neon-sm'
                  : 'border-cyber-border hover:border-slate-600'
              }`}
            >
              {/* Highlight bar */}
              <div className={`absolute top-0 left-0 right-0 h-1 transition ${
                isGateway ? 'bg-cyan-500' : isHost ? 'bg-cyber-neon' : 'bg-slate-700 group-hover:bg-cyber-neon'
              }`} />

              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-cyber-black border border-cyber-border">
                  {getDeviceIcon(dev.role)}
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                  isGateway 
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-800' 
                    : isHost 
                    ? 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon' 
                    : 'bg-cyber-card text-slate-300 border-cyber-border'
                }`}>
                  {isGateway ? 'GATEWAY' : isHost ? 'DEFENSE SENSOR' : 'SUBSTATION'}
                </span>
              </div>

              <div>
                <div className="text-xs font-bold text-white truncate" title={dev.device_name}>
                  {dev.device_name || dev.ip}
                </div>
                <div className="text-sm font-black text-cyber-neon tracking-tight mt-0.5">
                  {dev.ip}
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                  MAC: {dev.mac || '---'}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-cyber-border/80 flex items-center justify-between text-[10px]">
                <span className="text-slate-400 truncate max-w-[120px]">{dev.vendor}</span>
                <span className="text-slate-300 font-bold">
                  {ports.length} Open {ports.length === 1 ? 'Port' : 'Ports'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Node Detailed HUD Card */}
      {selectedDevice && (
        <div className="cyber-card rounded-xl p-4 border border-cyber-border-neon bg-cyber-darker/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-cyber-black border border-cyber-border text-cyber-neon shadow-neon-sm">
              {getDeviceIcon(selectedDevice.role)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{selectedDevice.device_name || selectedDevice.ip}</span>
                <span className="text-xs text-cyber-neon font-black">[{selectedDevice.ip}]</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Hardware Vendor: <strong className="text-slate-200">{selectedDevice.vendor}</strong> • OS Fingerprint: <strong className="text-slate-200">{selectedDevice.os_fingerprint || selectedDevice.os}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-slate-400 uppercase">Open Ports:</span>
            {(selectedDevice.open_ports || selectedDevice.ports || []).map((p, pIdx) => (
              <span key={pIdx} className="px-2 py-0.5 rounded bg-cyber-black text-cyber-neon border border-cyber-border font-bold text-xs">
                :{p}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
