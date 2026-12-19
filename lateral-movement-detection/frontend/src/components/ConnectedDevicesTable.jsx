import React, { useState } from 'react';
import { Wifi, ShieldAlert, Laptop, Server, Smartphone, Router, AlertTriangle, Lock, RefreshCw, Info } from 'lucide-react';
import { rescanConnectedDevices } from '../services/api';

export default function ConnectedDevicesTable({ devices: initialDevices = [], onRescan }) {
  const [isScanning, setIsScanning] = useState(false);
  const [localDevices, setLocalDevices] = useState(null);

  const rawDevices = localDevices || initialDevices || [];

  const handleManualRescan = async () => {
    try {
      setIsScanning(true);
      const res = await rescanConnectedDevices();
      if (res && res.devices) {
        setLocalDevices(res.devices);
      }
      if (onRescan) {
        await onRescan(true);
      }
    } catch (err) {
      console.error('Failed to rescan subnet:', err);
    } finally {
      setIsScanning(false);
    }
  };

  const getDeviceIcon = (role = '') => {
    const r = String(role || '').toLowerCase();
    if (r.includes('gateway') || r.includes('router')) return <Router className="w-4 h-4 text-cyan-400" />;
    if (r.includes('server') || r.includes('directory')) return <Server className="w-4 h-4 text-indigo-400" />;
    if (r.includes('phone') || r.includes('mobile') || r.includes('smartphone')) return <Smartphone className="w-4 h-4 text-cyber-neon" />;
    if (r.includes('compromised') || r.includes('rogue')) return <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />;
    return <Laptop className="w-4 h-4 text-slate-300" />;
  };

  const getRiskBadge = (risk = '', mitmAlert = false) => {
    const r = String(risk || '');
    if (mitmAlert || r.toUpperCase().includes('CRITICAL') || r.toUpperCase().includes('MITM')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950 text-rose-300 border border-rose-600 font-mono font-bold text-[10px] animate-pulse">
          <AlertTriangle className="w-3 h-3 text-rose-400" />
          MITM / ARP SPOOF
        </span>
      );
    }
    if (r.toUpperCase().includes('HIGH') || r.toUpperCase().includes('LATERAL')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/80 text-rose-300 border border-rose-700 font-mono font-bold text-[10px] animate-pulse">
          <ShieldAlert className="w-3 h-3 text-rose-400" />
          {r || 'High Risk'}
        </span>
      );
    }
    if (r.toUpperCase().includes('INFRASTRUCTURE') || r.toUpperCase().includes('TARGET') || r.toUpperCase().includes('CRITICAL')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-950/80 text-amber-300 border border-amber-700 font-mono text-[10px]">
          <Lock className="w-3 h-3 text-amber-400" />
          {r || 'Critical Asset'}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded bg-cyber-neon-dim text-cyber-neon border border-cyber-border-neon font-mono text-[10px] font-bold">
        {r || 'Monitored Safe'}
      </span>
    );
  };

  return (
    <div className="cyber-card rounded-2xl overflow-hidden mb-8 border border-cyber-border">
      {/* Scope Disclaimer Banner */}
      <div className="p-3 bg-cyber-card/60 border-b border-cyber-border flex items-center justify-between text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-cyber-neon shrink-0" />
          <span>
            <strong className="text-slate-200">Sensor Telemetry:</strong> Discovers live subnet stations via ARP table cache, ICMP echo broadcast sweep &amp; passive TTL OS fingerprinting.
          </span>
        </div>
        <span className="hidden md:inline-block px-2 py-0.5 rounded bg-cyber-neon-dim text-cyber-neon text-[10px] font-bold border border-cyber-border-neon">
          WI-FI SUBNET DISCOVERY
        </span>
      </div>

      {/* Header */}
      <div className="p-5 border-b border-cyber-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-cyber-darker/60">
        <div>
          <div className="flex items-center gap-2">
            <Wifi className="w-5 h-5 text-cyber-neon" />
            <h2 className="text-sm font-mono font-bold tracking-wider text-white uppercase">
              SUBNET DEVICES &amp; PASSIVE OS FINGERPRINTING
            </h2>
            <span className="bg-cyber-neon-dim text-cyber-neon text-[10px] px-2.5 py-0.5 rounded border border-cyber-border-neon font-mono font-bold">
              {rawDevices.length} NODES ONLINE
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            Hardware vendor lookup (IEEE OUI), passive TTL operating system estimation, and open admin port recon.
          </p>
        </div>

        <button
          onClick={handleManualRescan}
          disabled={isScanning}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-mono font-bold border transition ${
            isScanning
              ? 'bg-cyber-card text-slate-500 border-cyber-border cursor-not-allowed'
              : 'bg-cyber-neon-dim hover:bg-cyber-neon text-cyber-neon hover:text-cyber-black border-cyber-border-neon shadow-neon-sm'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          {isScanning ? 'Sweeping Subnet...' : 'Rescan Subnet'}
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono">
          <thead className="bg-cyber-card/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-cyber-border">
            <tr>
              <th className="py-3 px-4">DEVICE HOST NAME</th>
              <th className="py-3 px-4">IP &amp; MAC ADDRESS</th>
              <th className="py-3 px-4">OS (TTL FINGERPRINT)</th>
              <th className="py-3 px-4">HARDWARE VENDOR</th>
              <th className="py-3 px-4">OPEN PORTS</th>
              <th className="py-3 px-4">DEVICE ROLE</th>
              <th className="py-3 px-4 text-right">LATERAL RISK</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cyber-border/60">
            {rawDevices.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-500 font-mono">
                  Scanning local Wi-Fi subnet for connected hardware... Click "Rescan Subnet" above.
                </td>
              </tr>
            ) : (
              rawDevices.map((dev, idx) => {
                const ports = dev.open_ports || dev.ports || [];
                const osName = dev.os_fingerprint || dev.os || 'Standard Network Node';
                const riskRating = dev.risk_rating || dev.risk_level || 'Monitored Safe';
                const roleName = dev.role || 'Host Station';
                const devName = dev.device_name || dev.ip;

                return (
                  <tr key={idx} className="hover:bg-cyber-card/40 transition">
                    {/* Name with icon */}
                    <td className="py-3 px-4 whitespace-nowrap font-bold text-slate-200">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-cyber-card border border-cyber-border">
                          {getDeviceIcon(roleName)}
                        </div>
                        <span className="truncate max-w-[180px]" title={devName}>
                          {devName}
                        </span>
                      </div>
                    </td>

                    {/* IP & MAC */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-cyber-neon font-bold">{dev.ip}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{dev.mac || '---'}</div>
                    </td>

                    {/* OS Fingerprint */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-300">
                      <span className="px-2 py-0.5 rounded bg-cyber-card border border-cyber-border text-slate-300 text-[11px]">
                        {osName}
                      </span>
                    </td>

                    {/* Vendor */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-200 font-bold">
                      {dev.vendor || 'Unknown Vendor'}
                    </td>

                    {/* Open Ports */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex gap-1 flex-wrap">
                        {ports.length > 0 ? (
                          ports.map((p, pIdx) => (
                            <span
                              key={pIdx}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                                p === 445 || p === 3389 
                                ? 'bg-rose-950 text-rose-300 border-rose-800' 
                                : p === 4455
                                ? 'bg-amber-950 text-amber-300 border-amber-800 animate-pulse'
                                : 'bg-cyber-card text-cyber-neon border-cyber-border'
                              }`}
                            >
                              :{p}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500 text-[11px]">No open ports</span>
                        )}
                      </div>
                    </td>

                    {/* Device Role */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-[11px] font-semibold text-slate-300">
                        {roleName}
                      </span>
                    </td>

                    {/* Risk Badge */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {getRiskBadge(riskRating, dev.mitm_alert)}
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
