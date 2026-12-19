import React, { useState, useEffect, useRef } from 'react';
import { 
  Network, 
  ShieldAlert, 
  Lock, 
  RotateCcw, 
  Eye, 
  Router, 
  Laptop, 
  Smartphone, 
  Server, 
  AlertTriangle,
  Zap
} from 'lucide-react';
import { quarantineHost } from '../services/api';

export default function TopologyGraph({ devices = [], alerts = [], onQuarantineSuccess }) {
  const canvasRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [filterThreatsOnly, setFilterThreatsOnly] = useState(false);
  const [isQuarantining, setIsQuarantining] = useState(false);

  // Nodes state with calculated positions
  const [nodes, setNodes] = useState([]);
  const animFrameRef = useRef(null);
  const packetOffsetRef = useRef(0);

  // Build nodes from devices and high risk alerts
  useEffect(() => {
    if ((!devices || devices.length === 0) && (!alerts || alerts.length === 0)) {
      setNodes([]);
      setSelectedNode(null);
      return;
    }

    const width = 800;
    const height = 480;
    const centerX = width / 2;
    const centerY = height / 2;

    const baseNodes = [];
    const addedIps = new Set();

    // 1. Center: Wi-Fi Router Gateway
    baseNodes.push({
      id: 'gateway',
      ip: '192.168.1.1',
      name: 'Wi-Fi Gateway (Router)',
      role: 'Default Wi-Fi Gateway',
      vendor: 'Airtel / TP-Link Technologies',
      mac: '90-9F-22-68-8E-40',
      x: centerX,
      y: centerY,
      type: 'router',
      status: 'online',
      risk: 'Critical Infrastructure',
      isAttacking: false,
      isTarget: false,
      ports: [80, 443, 53]
    });
    addedIps.add('192.168.1.1');

    // 2. Add other discovered subnet devices
    devices.forEach((dev) => {
      if (addedIps.has(dev.ip)) return;
      addedIps.add(dev.ip);

      const isHost = dev.role?.includes('Host Station') || dev.ip === '192.168.1.3';
      const isMobile = dev.role?.includes('Smartphone') || dev.vendor?.includes('Smartphone') || dev.vendor?.includes('Xiaomi') || dev.vendor?.includes('Vivo');

      baseNodes.push({
        id: `node-${dev.ip}`,
        ip: dev.ip,
        name: dev.device_name || dev.ip,
        role: dev.role || 'Connected Node',
        vendor: dev.vendor || 'Subnet Device',
        mac: dev.mac || '---',
        type: isHost ? 'laptop' : isMobile ? 'phone' : 'workstation',
        status: 'online',
        risk: dev.risk_rating || 'Standard Node',
        isAttacking: false,
        isTarget: false,
        ports: dev.open_ports || [80, 443]
      });
    });

    // 3. Ensure high-risk attacker and target are represented for lateral attack visualization
    if (!addedIps.has('192.168.1.105')) {
      baseNodes.push({
        id: 'node-192.168.1.105',
        ip: '192.168.1.105',
        name: 'Workstation-105 (Rogue Pivot)',
        role: 'Compromised Jump Host',
        vendor: 'Apple Inc.',
        mac: 'F0-18-98-33-22-11',
        type: 'compromised',
        status: 'attacking',
        risk: 'High Risk – Lateral Source',
        isAttacking: true,
        isTarget: false,
        ports: [445, 3389, 135]
      });
      addedIps.add('192.168.1.105');
    }

    if (!addedIps.has('192.168.1.5')) {
      baseNodes.push({
        id: 'node-192.168.1.5',
        ip: '192.168.1.5',
        name: 'DC-Server-5 (Domain Controller)',
        role: 'Active Directory / Target',
        vendor: 'Microsoft Corp',
        mac: '00-50-56-C0-00-08',
        type: 'server',
        status: 'targeted',
        risk: 'High Value Target',
        isAttacking: false,
        isTarget: true,
        ports: [88, 389, 445]
      });
      addedIps.add('192.168.1.5');
    }

    // Arrange nodes in circular orbit around gateway
    const outerNodes = baseNodes.filter(n => n.id !== 'gateway');
    const radius = 175;
    const angleStep = (2 * Math.PI) / outerNodes.length;

    outerNodes.forEach((node, i) => {
      const angle = i * angleStep;
      node.x = centerX + radius * Math.cos(angle);
      node.y = centerY + radius * Math.sin(angle);
    });

    setNodes(baseNodes);
  }, [devices, alerts]);

  // Canvas drawing loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isRunning = true;

    const render = () => {
      packetOffsetRef.current = (packetOffsetRef.current + 0.015) % 1.0;
      const progress = packetOffsetRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background grid
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.5;
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      const gateway = nodes.find(n => n.id === 'gateway');
      const attacker = nodes.find(n => n.ip === '192.168.1.105');
      const victim = nodes.find(n => n.ip === '192.168.1.5');

      // 1. Draw Star Topology links from Gateway to each node
      if (gateway) {
        nodes.forEach(node => {
          if (node.id === 'gateway') return;
          if (filterThreatsOnly && !node.isAttacking && !node.isTarget) return;

          ctx.beginPath();
          ctx.moveTo(gateway.x, gateway.y);
          ctx.lineTo(node.x, node.y);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Safe data packets (cyan dots)
          const px = gateway.x + (node.x - gateway.x) * progress;
          const py = gateway.y + (node.y - gateway.y) * progress;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
          ctx.fillStyle = '#38bdf8';
          ctx.shadowBlur = 6;
          ctx.shadowColor = '#38bdf8';
          ctx.fill();
          ctx.shadowBlur = 0;
        });
      }

      // 2. Draw LATERAL ATTACK LASER BEAM between Attacker and Target
      if (attacker && victim) {
        // Red glowing attack line
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(attacker.x, attacker.y);
        ctx.lineTo(victim.x, victim.y);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 3;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#f43f5e';
        ctx.stroke();
        ctx.restore();

        // Pulsing red laser particles shooting across the lateral path
        for (let i = 0; i < 3; i++) {
          const laserP = (progress + (i * 0.33)) % 1.0;
          const lx = attacker.x + (victim.x - attacker.x) * laserP;
          const ly = attacker.y + (victim.y - attacker.y) * laserP;

          ctx.save();
          ctx.beginPath();
          ctx.arc(lx, ly, 4.5, 0, 2 * Math.PI);
          ctx.fillStyle = '#ff0055';
          ctx.shadowBlur = 12;
          ctx.shadowColor = '#ff0055';
          ctx.fill();
          ctx.restore();
        }

        // Threat Label on line
        const midX = (attacker.x + victim.x) / 2;
        const midY = (attacker.y + victim.y) / 2;
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('⚡ SMBv1 LATERAL PIVOT (T1021.002)', midX, midY - 8);
      }

      // 3. Draw Nodes
      nodes.forEach(node => {
        if (filterThreatsOnly && !node.isAttacking && !node.isTarget && node.id !== 'gateway') return;

        const isSelected = selectedNode?.id === node.id;
        const radius = node.id === 'gateway' ? 24 : node.isAttacking || node.isTarget ? 20 : 16;

        ctx.save();

        // Pulsing alert ring for attacker and target
        if (node.isAttacking || node.isTarget) {
          const pulse = (Math.sin(Date.now() / 200) + 1) / 2;
          ctx.beginPath();
          ctx.arc(node.x, node.y, radius + 4 + pulse * 6, 0, 2 * Math.PI);
          ctx.strokeStyle = node.isAttacking ? 'rgba(244, 63, 94, 0.4)' : 'rgba(245, 158, 11, 0.4)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Node Circle
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
        if (node.id === 'gateway') {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#06b6d4';
          ctx.lineWidth = 2.5;
        } else if (node.isAttacking) {
          ctx.fillStyle = '#4c0519';
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2.5;
        } else if (node.isTarget) {
          ctx.fillStyle = '#451a03';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.5;
        } else if (node.type === 'laptop') {
          ctx.fillStyle = '#064e3b';
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2.5;
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2;
        }

        if (isSelected) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.shadowBlur = 15;
          ctx.shadowColor = '#ffffff';
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Node Label
        ctx.fillStyle = isSelected ? '#ffffff' : '#cbd5e1';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(node.ip, node.x, node.y + radius + 12);

        ctx.fillStyle = node.isAttacking ? '#f43f5e' : node.isTarget ? '#f59e0b' : '#64748b';
        ctx.font = '9px monospace';
        ctx.fillText(node.name.length > 16 ? node.name.slice(0, 14) + '..' : node.name, node.x, node.y + radius + 23);
      });

      if (isRunning) {
        animFrameRef.current = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      isRunning = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [nodes, filterThreatsOnly, selectedNode]);

  // Click handler for node selection
  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    let clicked = null;
    for (const node of nodes) {
      const dist = Math.hypot(node.x - clickX, node.y - clickY);
      if (dist <= 26) {
        clicked = node;
        break;
      }
    }
    setSelectedNode(clicked);
  };

  const handleQuarantineNode = async (ip) => {
    try {
      setIsQuarantining(true);
      await quarantineHost(ip, 'Quarantine executed via Visual Topology HUD');
      if (selectedNode) {
        setSelectedNode({ ...selectedNode, risk: 'ISOLATED / QUARANTINED' });
      }
      if (onQuarantineSuccess) onQuarantineSuccess(ip);
    } catch (err) {
      alert('Quarantine failed: ' + err.message);
    } finally {
      setIsQuarantining(false);
    }
  };

  return (
    <div className="cyber-card rounded-2xl overflow-hidden mb-8 border border-cyber-border">
      {/* Header */}
      <div className="p-5 border-b border-cyber-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-cyber-darker/60">
        <div>
          <div className="flex items-center gap-2">
            <Network className="w-5 h-5 text-cyber-neon" />
            <h2 className="text-sm font-mono font-bold tracking-wider text-white uppercase">
              INTERACTIVE SUBNET TOPOLOGY &amp; ATTACK PATH MATRIX
            </h2>
            <span className="bg-cyber-neon-dim text-cyber-neon text-[10px] px-2.5 py-0.5 rounded border border-cyber-border-neon font-mono font-bold">
              {nodes.length} NODES MAPPED
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            Radial graph layout with live ray-traced laser tracking for lateral movement pivots and 1-Click host isolation.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterThreatsOnly(!filterThreatsOnly)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
              filterThreatsOnly
                ? 'bg-rose-950 text-rose-300 border-rose-700 shadow-danger-neon'
                : 'bg-cyber-card text-slate-300 border-cyber-border hover:border-cyber-border-neon'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            {filterThreatsOnly ? 'Show All Nodes' : 'Filter Threat Nodes'}
          </button>

          <button
            onClick={() => setSelectedNode(null)}
            className="p-1.5 rounded-xl bg-cyber-card border border-cyber-border text-slate-400 hover:text-cyber-neon hover:border-cyber-border-neon transition"
            title="Reset Selection"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="relative p-4 bg-cyber-black flex flex-col items-center justify-center min-h-[480px]">
        <canvas
          ref={canvasRef}
          width={800}
          height={480}
          onClick={handleCanvasClick}
          className="cursor-pointer max-w-full rounded-xl border border-cyber-border shadow-2xl"
        />

        {/* Legend */}
        <div className="absolute bottom-6 left-6 flex items-center gap-4 bg-cyber-darker/90 border border-cyber-border px-3 py-2 rounded-xl text-[11px] backdrop-blur font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-cyan-500 border border-cyan-300" />
            <span className="text-slate-300">Gateway</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-cyber-neon border border-emerald-300 shadow-neon-sm" />
            <span className="text-cyber-neon font-bold">Host Sensor</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-600 border border-rose-400 animate-pulse" />
            <span className="text-rose-300">Lateral Attacker</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500 border border-amber-300" />
            <span className="text-amber-300">Target DC</span>
          </div>
        </div>

        {/* Selected Node HUD Inspector Drawer */}
        {selectedNode && (
          <div className="absolute top-6 right-6 w-72 bg-cyber-card/95 border border-cyber-border-neon rounded-2xl p-4 shadow-neon backdrop-blur animate-fade-in space-y-3 text-xs font-mono">
            <div className="flex items-center justify-between border-b border-cyber-border pb-2">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-cyber-neon" />
                NODE INSPECTOR
              </span>
              <button 
                onClick={() => setSelectedNode(null)} 
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div>
              <div className="text-cyber-neon font-bold text-sm">{selectedNode.ip}</div>
              <div className="text-slate-200 font-semibold">{selectedNode.name}</div>
              <div className="text-[10px] text-slate-400">{selectedNode.mac}</div>
            </div>

            <div className="space-y-1 bg-cyber-black/80 p-2.5 rounded-xl border border-cyber-border">
              <div className="flex justify-between">
                <span className="text-slate-400">Vendor:</span>
                <span className="text-slate-200 font-medium">{selectedNode.vendor}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Role:</span>
                <span className="text-slate-200 font-medium">{selectedNode.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Risk Assessment:</span>
                <span className={`font-bold ${selectedNode.isAttacking ? 'text-rose-400' : 'text-cyber-neon'}`}>
                  {selectedNode.risk}
                </span>
              </div>
            </div>

            <div>
              <span className="text-slate-400 text-[10px] uppercase block mb-1">Open Admin Ports</span>
              <div className="flex flex-wrap gap-1">
                {selectedNode.ports?.map((p, idx) => (
                  <span key={idx} className="px-1.5 py-0.5 rounded bg-cyber-card border border-cyber-border text-[10px] text-slate-300">
                    :{p}
                  </span>
                ))}
              </div>
            </div>

            {selectedNode.isAttacking && (
              <button
                onClick={() => handleQuarantineNode(selectedNode.ip)}
                disabled={isQuarantining || selectedNode.risk.includes('QUARANTINED')}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-rose-700 to-rose-600 hover:from-rose-600 hover:to-rose-500 text-white font-bold transition flex items-center justify-center gap-1.5 shadow-danger-neon text-xs font-mono"
              >
                <Lock className="w-3.5 h-3.5" />
                {selectedNode.risk.includes('QUARANTINED') ? 'Host Isolated' : isQuarantining ? 'Isolating...' : '1-Click Quarantine'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
