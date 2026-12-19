import React from 'react';
import { Wifi, Cpu, Pause, Radio, Laptop, ArrowRight, Disc, Trash2 } from 'lucide-react';

export default function ModeControllerBanner({ 
  sensorStatus, 
  activeMode, 
  onToggleMode, 
  isToggling, 
  isRecording, 
  onToggleRecording,
  onClearLogs
}) {
  const currentMode = activeMode || sensorStatus?.mode || 'simulation';
  const recordingActive = isRecording !== undefined ? isRecording : (sensorStatus?.recording || false);

  return (
    <div className="cyber-card rounded-2xl p-4 mb-6 border border-cyber-border shadow-neon-sm relative overflow-hidden">
      {/* Top green cyber accent */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyber-neon to-transparent opacity-50"></div>

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        {/* Left: Mode Title & Info */}
        <div className="flex items-center gap-3.5">
          <div className={`p-3 rounded-xl border transition shadow-lg ${
            currentMode === 'wifi'
              ? 'bg-cyber-neon-dim text-cyber-neon border-cyber-border-neon shadow-neon-sm'
              : currentMode === 'simulation'
              ? 'bg-indigo-950/60 text-indigo-400 border-indigo-700/60'
              : 'bg-cyber-card text-slate-400 border-cyber-border'
          }`}>
            {currentMode === 'wifi' ? (
              <Wifi className="w-5 h-5 animate-pulse" />
            ) : currentMode === 'simulation' ? (
              <Cpu className="w-5 h-5" />
            ) : (
              <Pause className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] uppercase tracking-wider font-mono font-bold text-slate-400">
                TELEMETRY INGESTION:
              </span>
              <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded border transition-all ${
                currentMode === 'wifi'
                  ? 'bg-cyber-neon text-cyber-black border-cyber-neon shadow-neon-sm'
                  : currentMode === 'simulation'
                  ? 'bg-indigo-950 text-indigo-300 border-indigo-600'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}>
                {currentMode === 'wifi' ? '● VIEWING LIVE LAPTOP WI-FI' : currentMode === 'simulation' ? '● SIMULATION ENGINE STREAM' : '|| PAUSED'}
              </span>

              {/* Database Recording State Badge */}
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                recordingActive
                  ? 'bg-rose-950/80 text-rose-300 border-rose-600 animate-pulse font-bold'
                  : 'bg-cyber-card text-slate-400 border-cyber-border'
              }`}>
                {recordingActive ? '🔴 REC ACTIVE (SAVING TO DB)' : '⚪ STREAM ONLY'}
              </span>
            </div>

            <div className="flex items-center gap-2 mt-1 text-xs text-slate-300 font-mono">
              <span className="flex items-center gap-1 text-slate-400">
                <Laptop className="w-3.5 h-3.5 text-cyber-neon" />
                {sensorStatus?.hostname || 'Laptop'} ({sensorStatus?.local_ip || '127.0.0.1'})
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-400">
                Streamed: <strong className={currentMode === 'wifi' ? 'text-cyber-neon' : 'text-indigo-400'}>{sensorStatus?.flows_captured || 0}</strong> flows
              </span>
            </div>
          </div>
        </div>

        {/* Center: Last Flow Telemetry Pill */}
        {sensorStatus?.last_flow && (
          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyber-black/80 border border-cyber-border font-mono text-xs">
            <Radio className={`w-3.5 h-3.5 animate-pulse ${currentMode === 'wifi' ? 'text-cyber-neon' : 'text-indigo-400'}`} />
            <span className="text-slate-400 text-[11px]">Last:</span>
            <span className={`font-semibold text-[11px] ${sensorStatus.last_flow.source_type === 'Live Wi-Fi' ? 'text-cyber-neon' : 'text-indigo-400'}`}>
              [{sensorStatus.last_flow.source_type}]
            </span>
            <span className="text-slate-300 text-[11px]">{sensorStatus.last_flow.src_ip}</span>
            <ArrowRight className="w-3 h-3 text-slate-600" />
            <span className="text-slate-300 text-[11px]">{sensorStatus.last_flow.dst_ip}</span>
            <span className="px-1.5 py-0.5 rounded bg-cyber-card text-[10px] text-slate-300 border border-cyber-border">
              {sensorStatus.last_flow.protocol}
            </span>
          </div>
        )}

        {/* Right: Actions, Mode Buttons & Record Button */}
        <div className="flex items-center flex-wrap gap-2 w-full lg:w-auto">
          {/* Mode Switcher Group */}
          <div className="flex items-center gap-1 p-1 bg-cyber-black/90 rounded-xl border border-cyber-border">
            <button
              onClick={() => onToggleMode('simulation')}
              disabled={isToggling}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition ${
                currentMode === 'simulation'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              Simulation
            </button>

            <button
              onClick={() => onToggleMode('wifi')}
              disabled={isToggling}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition ${
                currentMode === 'wifi'
                  ? 'bg-cyber-neon text-cyber-black font-bold shadow-neon-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              Live Wi-Fi
            </button>

            <button
              onClick={() => onToggleMode('idle')}
              disabled={isToggling}
              className={`p-1.5 rounded-lg text-xs font-medium transition ${
                currentMode === 'idle'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
              title="Pause Ingestion"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* RECORD BUTTON */}
          <button
            onClick={onToggleRecording}
            title={recordingActive ? "Stop saving flows to database" : "Start saving flows to database"}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition border ${
              recordingActive
                ? 'bg-rose-950/80 border-rose-600 text-rose-300 shadow-danger-neon'
                : 'bg-cyber-card border-cyber-border text-slate-400 hover:text-white hover:border-slate-600'
            }`}
          >
            <Disc className={`w-3.5 h-3.5 ${recordingActive ? 'animate-spin text-rose-400' : 'text-slate-500'}`} />
            <span>{recordingActive ? 'Stop Rec' : 'Record'}</span>
          </button>

          {/* CLEAR LOGS BUTTON */}
          <button
            onClick={onClearLogs}
            title="Purge stored database records for this mode"
            className="p-2 rounded-xl bg-cyber-card hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-cyber-border hover:border-rose-800 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
