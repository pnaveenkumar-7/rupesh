import React from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { PieChart, TrendingUp, Layers } from 'lucide-react';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler
);

export default function ChartsSection({ stats, mode }) {
  const isWifi = mode === 'wifi';
  const hasStats = Boolean(stats);
  const normal = hasStats ? (stats.normal_count ?? 0) : 0;
  const suspicious = hasStats ? (stats.suspicious_count ?? 0) : 0;
  const attack = hasStats ? (stats.attack_count ?? 0) : 0;

  // 1. Doughnut: Threat Distribution
  const doughnutData = {
    labels: ['Normal Traffic', 'Suspicious Probes', 'Lateral Movement Attacks'],
    datasets: [
      {
        data: [normal, suspicious, attack],
        backgroundColor: [
          'rgba(0, 255, 102, 0.85)',
          'rgba(255, 170, 0, 0.85)',
          'rgba(255, 0, 85, 0.9)'
        ],
        borderColor: [
          '#00ff66',
          '#ffaa00',
          '#ff0055'
        ],
        borderWidth: 2,
        hoverOffset: 6
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#cbd5e1',
          boxWidth: 12,
          padding: 14,
          font: { size: 11, family: 'JetBrains Mono' }
        }
      },
      tooltip: {
        backgroundColor: '#060b14',
        titleColor: '#00ff66',
        bodyColor: '#e2e8f0',
        borderColor: '#162844',
        borderWidth: 1,
        padding: 10
      }
    },
    cutout: '70%'
  };

  // 2. Timeline Activity
  const timeline = hasStats && stats?.activity_timeline ? stats.activity_timeline : [];

  const lineData = {
    labels: timeline.map(t => t.time),
    datasets: [
      {
        label: isWifi ? 'Normal Wi-Fi Flows' : 'Normal Flows',
        data: timeline.map(t => t.normal),
        borderColor: '#00ff66',
        backgroundColor: 'rgba(0, 255, 102, 0.12)',
        tension: 0.35,
        fill: true,
        pointRadius: 3,
        pointBackgroundColor: '#00ff66'
      },
      {
        label: 'Lateral Movement (High Risk)',
        data: timeline.map(t => t.attack),
        borderColor: '#ff0055',
        backgroundColor: 'rgba(255, 0, 85, 0.25)',
        tension: 0.35,
        fill: true,
        pointRadius: 4,
        pointBackgroundColor: '#ff0055'
      }
    ]
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#94a3b8',
          boxWidth: 10,
          font: { size: 10, family: 'JetBrains Mono' }
        }
      },
      tooltip: {
        backgroundColor: '#060b14',
        borderColor: '#162844',
        borderWidth: 1
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(22, 40, 68, 0.4)' },
        ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' } }
      },
      y: {
        grid: { color: 'rgba(22, 40, 68, 0.4)' },
        ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' }, stepSize: 1 }
      }
    }
  };

  // 3. Protocol Distribution
  const protocols = hasStats && stats?.protocol_distribution ? stats.protocol_distribution : {};

  const barData = {
    labels: Object.keys(protocols),
    datasets: [
      {
        label: 'Traffic Volume by Protocol',
        data: Object.values(protocols),
        backgroundColor: [
          'rgba(0, 255, 102, 0.8)',
          'rgba(0, 240, 255, 0.8)',
          'rgba(168, 85, 247, 0.8)',
          'rgba(255, 170, 0, 0.8)',
          'rgba(255, 0, 85, 0.8)'
        ],
        borderRadius: 6
      }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#94a3b8', font: { size: 10, family: 'JetBrains Mono' } }
      },
      y: {
        grid: { color: 'rgba(22, 40, 68, 0.4)' },
        ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' } }
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 font-mono">
      {/* Chart 1: Ratio Doughnut */}
      <div className="cyber-card rounded-2xl p-5 border border-cyber-border">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-cyber-border">
          <div className="flex items-center gap-2">
            <PieChart className="w-4 h-4 text-cyber-neon" />
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
              ML THREAT CLUSTER RATIO
            </h3>
          </div>
          <span className="text-[10px] text-slate-400">
            {isWifi ? 'Wi-Fi Traffic' : 'Evaluation Set'}
          </span>
        </div>
        <div className="h-56 relative flex items-center justify-center">
          <Doughnut data={doughnutData} options={doughnutOptions} />
        </div>
      </div>

      {/* Chart 2: Time Series Activity */}
      <div className="cyber-card rounded-2xl p-5 border border-cyber-border">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-cyber-border">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
              TEMPORAL INTRUSION ACTIVITY
            </h3>
          </div>
          <span className="text-[10px] text-slate-400">
            Rolling Window
          </span>
        </div>
        <div className="h-56">
          <Line data={lineData} options={lineOptions} />
        </div>
      </div>

      {/* Chart 3: Protocol Bar Chart */}
      <div className="cyber-card rounded-2xl p-5 border border-cyber-border">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-cyber-border">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
              PROTOCOL DISTRIBUTION
            </h3>
          </div>
          <span className="text-[10px] text-slate-400">
            Top Administrative Vectors
          </span>
        </div>
        <div className="h-56">
          <Bar data={barData} options={barOptions} />
        </div>
      </div>
    </div>
  );
}
