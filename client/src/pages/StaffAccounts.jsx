import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { usersApi, teachersApi } from '../api';
import toast from 'react-hot-toast';

export default function StaffAccounts() {
  const [data, setData] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name:'', email:'', password:'', role:'STAFF', teacher_id:'', is_active:true });

  useEffect(() => { load(); }, []);
  async function load() {
    try {
      const [u, t] = await Promise.all([usersApi.getAll(), teachersApi.getAll()]);
      setData(u.data); setTeachers(t.data);
    } catch { toast.error('Failed'); }
  }

  function openAdd() { setEditing(null); setForm({ name:'', email:'', password:'', role:'STAFF', teacher_id:'', is_active:true }); setModalOpen(true); }
  function openEdit(row) { setEditing(row); setForm({ name:row.name, email:row.email, password:'', role:row.role, teacher_id:row.teacher_id||'', is_active:row.is_active }); setModalOpen(true); }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editing) { await usersApi.update(editing.user_id, form); toast.success('Updated!'); }
      else { await usersApi.create(form); toast.success('Created!'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }

  async function handleDelete(row) {
    if (!confirm('Delete user "' + row.name + '"?')) return;
    try { await usersApi.delete(row.user_id); toast.success('Deleted!'); load(); }
    catch { toast.error('Failed'); }
  }

  const inputCls = "w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50";
  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    { header: 'Role', render: r => <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (r.role === 'ADMIN' ? 'bg-primary/15 text-primary-light' : 'bg-secondary/15 text-secondary')}>{r.role}</span> },
    { header: 'Teacher', accessor: 'teacher_name', render: r => r.teacher_name || '—' },
    { header: 'Active', render: r => <span className={'text-xs ' + (r.is_active ? 'text-success' : 'text-danger')}>{r.is_active ? 'Yes' : 'No'}</span> },
  ];

  return (
    <div>
      <DataTable title="Staff Accounts" columns={columns} data={data} onAdd={openAdd} onEdit={openEdit} onDelete={handleDelete} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit User' : 'Create User'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="block text-sm font-medium text-muted mb-1">Name</label>
            <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required className={inputCls} /></div>
          <div><label className="block text-sm font-medium text-muted mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required className={inputCls} /></div>
          <div><label className="block text-sm font-medium text-muted mb-1">Password {editing && '(leave blank to keep current)'}</label>
            <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} {...(!editing && {required:true})} minLength={6} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium text-muted mb-1">Role</label>
              <select value={form.role} onChange={e => setForm({...form, role: e.target.value})} className={inputCls}>
                <option value="ADMIN">ADMIN</option><option value="STAFF">STAFF</option></select></div>
            <div><label className="block text-sm font-medium text-muted mb-1">Link to Teacher</label>
              <select value={form.teacher_id} onChange={e => setForm({...form, teacher_id: e.target.value})} className={inputCls}>
                <option value="">None</option>
                {teachers.map(t => <option key={t.teacher_id} value={t.teacher_id}>{t.name}</option>)}</select></div>
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="is_active" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})} className="rounded border-dark-border" />
            <label htmlFor="is_active" className="text-sm text-muted">Active</label>
          </div>
          <button type="submit" className="w-full py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium">{editing ? 'Update' : 'Create'}</button>
        </form>
      </Modal>
    </div>
  );
}
