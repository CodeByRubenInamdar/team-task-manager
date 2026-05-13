import { useState, useEffect } from 'react';
import API from '../api/axios';
import { FolderKanban, ListTodo, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';

const statusColors = { todo: '#9ca3af', 'in-progress': '#0891b2', review: '#d97706', done: '#16a34a' };
const priorityColors = { low: '#16a34a', medium: '#0891b2', high: '#d97706', urgent: '#dc2626' };

const formatDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/dashboard').then((r) => setData(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}><div className="spinner" /></div>;
  if (!data) return <div className="page-body" style={{ color: 'var(--text-muted)' }}>Failed to load data.</div>;

  const maxStatus = Math.max(...Object.values(data.statusCounts), 1);
  const maxPriority = Math.max(...Object.values(data.priorityCounts), 1);

  return (
    <>
      <div className="page-header"><h2>Dashboard</h2></div>
      <div className="page-body">

        {/* Stats */}
        <div className="stats-grid">
          {[
            { label: 'Projects', value: data.totalProjects, icon: <FolderKanban size={18} />, color: '#2563eb', bg: '#eff6ff' },
            { label: 'Total Tasks', value: data.totalTasks, icon: <ListTodo size={18} />, color: '#0891b2', bg: '#ecfeff' },
            { label: 'Assigned to Me', value: data.myTasks, icon: <CheckCircle2 size={18} />, color: '#16a34a', bg: '#f0fdf4' },
            { label: 'Overdue', value: data.overdueTasks, icon: <AlertTriangle size={18} />, color: '#dc2626', bg: '#fef2f2' },
          ].map((s) => (
            <div className="stat-card" key={s.label}>
              <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
              <div className="stat-info"><h3>{s.value}</h3><p>{s.label}</p></div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="chart-container">
          <div className="chart-card">
            <h3>By Status</h3>
            <div className="bar-chart">
              {Object.entries(data.statusCounts).map(([k, v]) => (
                <div className="bar-item" key={k}>
                  <span className="bar-label">{k.replace('-', ' ')}</span>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${(v / maxStatus) * 100}%`, background: statusColors[k] }} /></div>
                  <span className="bar-value">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="chart-card">
            <h3>By Priority</h3>
            <div className="bar-chart">
              {Object.entries(data.priorityCounts).map(([k, v]) => (
                <div className="bar-item" key={k}>
                  <span className="bar-label">{k}</span>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${(v / maxPriority) * 100}%`, background: priorityColors[k] }} /></div>
                  <span className="bar-value">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Tasks */}
        {data.recentTasks.length > 0 && (
          <div className="recent-tasks">
            <h3>Recent Tasks</h3>
            <table className="task-table">
              <thead>
                <tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Due</th></tr>
              </thead>
              <tbody>
                {data.recentTasks.map((t) => (
                  <tr key={t._id}>
                    <td style={{ fontWeight: 500 }}>{t.title}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: t.project?.color || '#2563eb', flexShrink: 0 }} />
                        {t.project?.name || '—'}
                      </span>
                    </td>
                    <td><span className={`status-badge status-${t.status}`}>{t.status.replace('-', ' ')}</span></td>
                    <td><span className={`priority-badge priority-${t.priority}`}>{t.priority}</span></td>
                    <td>
                      <span className={`due-date ${t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done' ? 'overdue' : ''}`}>
                        <Clock size={11} /> {formatDate(t.dueDate)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </>
  );
}
