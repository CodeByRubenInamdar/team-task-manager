import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { Plus, FolderKanban, Users, Trash2, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const COLORS = ['#2563eb', '#7c3aed', '#0891b2', '#16a34a', '#d97706', '#dc2626', '#db2777', '#ea580c'];

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: '#2563eb' });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const fetch = async () => {
    try { const r = await API.get('/projects'); setProjects(r.data); }
    catch { toast.error('Failed to load projects'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await API.post('/projects', form);
      toast.success('Project created');
      setShowModal(false);
      setForm({ name: '', description: '', color: '#2563eb' });
      fetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!confirm('Delete this project and all its tasks?')) return;
    try { await API.delete(`/projects/${id}`); toast.success('Deleted'); fetch(); }
    catch { toast.error('Failed to delete'); }
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}><div className="spinner" /></div>;

  return (
    <>
      <div className="page-header">
        <h2>Projects</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}><Plus size={15} /> New Project</button>
      </div>
      <div className="page-body">
        {projects.length === 0 ? (
          <div className="empty-state">
            <FolderKanban />
            <h3>No projects yet</h3>
            <p>Create a project to start organizing your team's work.</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15} /> New Project</button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((p) => (
              <div key={p._id} className="project-card" style={{ '--project-color': p.color }} onClick={() => navigate(`/projects/${p._id}`)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <h3>{p.name}</h3>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <button className="btn btn-ghost btn-sm" style={{ padding: 4, color: 'var(--text-muted)' }} onClick={(e) => handleDelete(e, p._id)} title="Delete">
                      <Trash2 size={13} />
                    </button>
                    <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
                  </div>
                </div>
                <p className="desc">{p.description || 'No description provided.'}</p>
                <div className="project-meta">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)' }}>
                    <Users size={13} /> {p.members?.length || 0} member{p.members?.length !== 1 ? 's' : ''}
                  </div>
                  <div className="progress-info">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: p.taskCounts?.total ? `${(p.taskCounts.done / p.taskCounts.total) * 100}%` : '0%', background: p.color }} />
                    </div>
                    <span>{p.taskCounts?.done || 0}/{p.taskCounts?.total || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>New Project</h3>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Project Name</label>
                <input placeholder="e.g. Website Redesign" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus />
              </div>
              <div className="form-group">
                <label>Description <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
                <textarea placeholder="What is this project about?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} style={{ resize: 'vertical' }} />
              </div>
              <div className="form-group">
                <label>Color</label>
                <div className="color-swatches">
                  {COLORS.map((c) => (
                    <button type="button" key={c} className={`color-swatch${form.color === c ? ' active' : ''}`} style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />
                  ))}
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating…' : 'Create Project'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
