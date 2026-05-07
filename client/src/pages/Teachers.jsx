import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { teachersApi, departmentsApi } from '../api';
import toast from 'react-hot-toast';

export default function Teachers() {
  const [data, setData] = useState([]);
  const [depts, setDepts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name:'', initials:'', email:'', dept_id:'' });

  useEffect(() => { load(); loadDepts(); }, []);
  async function load() { try { const { data } = await teachersApi.getAll(); setData(data); } catch { toast.error('Failed'); } }
  async function loadDepts() { try { const { data } = await departmentsApi.getAll(); setDepts(data); } catch {} }

  function openAdd() { setEditing(null); setForm({ name:'', initials:'', email:'', dept_id: depts[0]?.dept_id||'' }); setModalOpen(true); }
  function openEdit(row) { setEditing(row); setForm({ name:row.name, initials:row.initials, email:row.email||'', dept_id:row.dept_id }); setModalOpen(true); }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editing) { await teachersApi.update(editing.teacher_id, form); toast.success('Updated!'); }
      else { await teachersApi.create(form); toast.success('Created!'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }

  async function handleDelete(row) {
    if (!confirm(`Delete "${row.name}"?`)) return;
    try { await teachersApi.delete(row.teacher_id); toast.success('Deleted!'); load(); }
    catch { toast.error('Failed'); }
  }

  const columns = [
    { header: 'Initials', render: r => <span className="px-2 py-0.5 bg-primary/15 text-primary-light rounded-md text-xs font-mono font-bold">{r.initials}</span> },
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    { header: 'Department', accessor: 'dept_name' },
  ];

  return (
    <div>
      <DataTable title="Teachers" columns={columns} data={data} onAdd={openAdd} onEdit={openEdit} onDelete={handleDelete} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Teacher' : 'Add Teacher'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-muted mb-1">Name</label>
              <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required
                className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted mb-1">Initials</label>
              <input value={form.initials} onChange={e => setForm({...form, initials: e.target.value})} required maxLength={10}
                className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Department</label>
            <select value={form.dept_id} onChange={e => setForm({...form, dept_id: e.target.value})}
              className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
              <option value="">Select...</option>
              {depts.map(d => <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>)}
            </select>
          </div>
          <button type="submit" className="w-full py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium transition-colors">
            {editing ? 'Update' : 'Create'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
