import React, { useState } from 'react';
import { Upload, X, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { uploadCSV } from '../services/api';

export default function UploadModal({ isOpen, onClose, onSuccess }) {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a CSV file first.');
      return;
    }

    try {
      setIsUploading(true);
      setError(null);
      const res = await uploadCSV(file);
      setResult(res);
      onSuccess();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to upload CSV file.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-black/80 backdrop-blur-md">
      <div className="cyber-card rounded-2xl w-full max-w-md p-6 shadow-neon border border-cyber-border relative font-mono">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-cyber-neon-dim text-cyber-neon border border-cyber-border-neon shadow-neon-sm">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">UPLOAD NETWORK LOG CSV</h3>
            <p className="text-[11px] text-slate-400 font-mono">Batch ingest held-out UNSW-NB15 flows</p>
          </div>
        </div>

        {/* Drop zone / Input */}
        <div className="border-2 border-dashed border-cyber-border hover:border-cyber-neon rounded-xl p-6 text-center cursor-pointer transition mb-4 bg-cyber-black/50">
          <input
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
            id="csv-file-input"
          />
          <label htmlFor="csv-file-input" className="cursor-pointer flex flex-col items-center">
            <FileText className="w-10 h-10 text-cyber-neon mb-2 animate-pulse" />
            <span className="text-xs font-semibold text-slate-200">
              {file ? file.name : 'Choose a CSV file or drag here'}
            </span>
            <span className="text-[10px] text-slate-500 mt-1">
              Supports standard UNSW-NB15 / CIC-IDS flow CSVs
            </span>
          </label>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs shadow-danger-neon">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-cyber-neon-dim border border-cyber-border-neon text-cyber-neon text-xs shadow-neon-sm">
            <CheckCircle className="w-4 h-4 shrink-0 text-cyber-neon" />
            <span>
              Ingested {result.processed_rows} records successfully! {result.alerts_generated} lateral alerts flagged.
            </span>
          </div>
        )}

        <div className="flex justify-end gap-3 font-mono">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-cyber-card hover:bg-cyber-cardHover text-slate-300 text-xs font-bold transition border border-cyber-border"
          >
            Close
          </button>
          <button
            onClick={handleUpload}
            disabled={!file || isUploading}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyber-neon hover:from-emerald-500 hover:to-cyber-neon-bright disabled:opacity-50 text-cyber-black text-xs font-bold shadow-neon transition"
          >
            {isUploading ? 'Ingesting Batch...' : 'Ingest & Classify'}
          </button>
        </div>
      </div>
    </div>
  );
}
