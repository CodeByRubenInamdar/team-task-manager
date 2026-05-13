import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { Plus, ArrowLeft, UserPlus, Trash2, Clock, Edit3, X } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUSES = [
  { key: 'todo', label: 'To Do', color: '#9ca3af' },
  { key: 'in-progress', label: 'In Progress', color: '#0891b2' },
  { key: 'review', label: 'Review', color: '#d97706' },
  { key: 'done', label: 'Done', color: '#16a34a' },
];

const emptyForm = { title: '', description: '', assignedTo: '', priority: 'medium', status: 'todo', dueDate: '' };

export default function ProjectDetail() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTask, setShowTask] = useState(false);
  const [showMember, setShowMember] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState(emptyForm);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('member');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [pRes, tRes] = await Promise.all([API.get(`/projects/${projectId}`), API.get(`/projects/${projectId}/tasks`)]);
      setProject(pRes.data); setTasks(tRes.data);
    } catch { toast.error('Failed to load project'); navigate('/projects'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [projectId]);

  const openCreate = () => { setEditingTask(null); setTaskForm(emptyForm); setShowTask(true); };
  const openEdit = (t) => {
    setEditingTask(t);
    setTaskForm({ title: t.title, description: t.description || '', assignedTo: t.assignedTo?._id || '', priority: t.priority, status: t.status, dueDate: t.dueDate ? t.dueDate.split('T')[0] : '' });
    setShowTask(true);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...taskForm };
      if (!payload.assignedTo) delete payload.assignedTo;
      if (!payload.dueDate) payload.dueDate = null;
      if (editingTask) { await API.put(`/projects/${projectId}/tasks/${editingTask._id}`, payload); toast.success('Task updated'); }
      else { await API.post(`/projects/${projectId}/tasks`, payload); toast.success('Task created'); }
      setShowTask(false); fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save task'); }
    finally { setSubmitting(false); }
  };

  const moveTask = async (task, newStatus) => {
    try { await API.put(`/projects/${projectId}/tasks/${task._id}`, { status: newStatus }); fetchData(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const deleteTask = async (id) => {
    if (!confirm('Delete this task?')) return;
    try { await API.delete(`/projects/${projectId}/tasks/${id}`); toast.success('Deleted'); fetchData(); }
    catch { toast.error('Failed to delete'); }
  };

  const handleAddMember = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      await API.post(`/projects/${projectId}/members`, { email: memberEmail, role: memberRole });
      toast.success('Member added'); setShowMember(false); setMemberEmail(''); fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const removeMember = async (userId) => {
    if (!confirm('Remove this member?')) return;
    try { await API.delete(`/projects/${projectId}/members/${userId}`); toast.success('Member removed'); fetchData(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
  const overdue = (d) => d && new Date(d) < new Date();

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}><div className="spinner" /></div>;
  if (!project) return null;

  return (
    <>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')} style={{ padding: '5px 8px' }}><ArrowLeft size={16} /></button>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: project.color, flexShrink: 0 }} />
          <h2>{project.name}</h2>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowMember(true)}><UserPlus size={14} /> Add Member</button>
          <button className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={14} /> Add Task</button>
        </div>
      </div>

      <div className="page-body">
        {/* Team Members */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 2 }}>Team:</span>
          {project.members?.map((m) => (
            <span key={m.user._id || m._id} className="member-chip">
              <div className="user-avatar" style={{ width: 22, height: 22, fontSize: 10, background: m.role === 'admin' ? project.color : '#9ca3af' }}>
                {(m.user.name || '?')[0]?.toUpperCase()}
              </div>
              <span style={{ fontSize: 12 }}>{m.user.name}</span>
              <span className={`role-badge role-${m.role}`}>{m.role}</span>
              {m.role !== 'admin' && (
                <button onClick={() => removeMember(m.user._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', color: 'var(--text-muted)' }} title="Remove">
                  <X size={11} />
                </button>
              )}
            </span>
          ))}
        </div>

        {/* Kanban Board */}
        <div className="task-board">
          {STATUSES.map((s) => {
            const col = tasks.filter((t) => t.status === s.key);
            return (
              <div className="task-column" key={s.key}>
                <div className="column-header">
                  <div className="column-title">
                    <span className="column-dot" style={{ background: s.color }} />
                    {s.label}
                  </div>
                  <span className="column-count">{col.length}</span>
                </div>
                <div className="task-list">
                  {col.map((t) => (
                    <div className="task-card" key={t._id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div className="title">{t.title}</div>
                        <div className="task-actions">
                          <button className="btn btn-ghost" style={{ padding: 3 }} onClick={() => openEdit(t)}><Edit3 size={12} /></button>
                          <button className="btn btn-ghost" style={{ padding: 3 }} onClick={() => deleteTask(t._id)}><Trash2 size={12} /></button>
                        </div>
                      </div>
                      {t.description && <div className="tdesc">{t.description}</div>}
                      <div className="task-footer">
                        <span className={`priority-badge priority-${t.priority}`}>{t.priority}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {t.dueDate && (
                            <span className={`due-date${overdue(t.dueDate) && t.status !== 'done' ? ' overdue' : ''}`}>
                              <Clock size={11} /> {fmt(t.dueDate)}
                            </span>
                          )}
                          {t.assignedTo && (
                            <div className="user-avatar" style={{ width: 20, height: 20, fontSize: 10 }} title={t.assignedTo.name}>
                              {t.assignedTo.name[0]?.toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="status-move-btns">
                        {STATUSES.filter((st) => st.key !== t.status).map((st) => (
                          <button key={st.key} onClick={() => moveTask(t, st.key)}>→ {st.label}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {col.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted)', fontSize: 13 }}>No tasks</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Task Modal */}
      {showTask && (
        <div className="modal-overlay" onClick={() => setShowTask(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingTask ? 'Edit Task' : 'New Task'}</h3>
            <form onSubmit={handleTaskSubmit}>
              <div className="form-group">
                <label>Title</label>
                <input placeholder="Task title" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required autoFocus />
              </div>
              <div className="form-group">
                <label>Description <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
                <textarea placeholder="Describe the task…" value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} rows={3} style={{ resize: 'vertical' }} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Priority</label>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}>
                    {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Assign To</label>
                  <select value={taskForm.assignedTo} onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}>
                    <option value="">Unassigned</option>
                    {project.members?.map((m) => <option key={m.user._id} value={m.user._id}>{m.user.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTask(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving…' : editingTask ? 'Update' : 'Create Task'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Modal */}
      {showMember && (
        <div className="modal-overlay" onClick={() => setShowMember(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Add Team Member</h3>
            <form onSubmit={handleAddMember}>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" placeholder="colleague@company.com" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} required autoFocus />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
                  <option value="member">Member — can update assigned tasks</option>
                  <option value="admin">Admin — full access</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMember(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Adding…' : 'Add Member'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
