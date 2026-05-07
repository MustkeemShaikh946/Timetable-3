import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { departmentsApi } from '../api';
import toast from 'react-hot-toast';

export default function Departments() {
  const [data, setData] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ dept_name: '', dept_code: '' });

  useEffect(() => { load(); }, []);

  async function load() {
    try { const { data } = await departmentsApi.getAll(); setData(data); }
    catch { toast.error('Failed to load departments'); }
  }

  function openAdd() { setEditing(null); setForm({ dept_name: '', dept_code: '' }); setModalOpen(true); }
  function openEdit(row) { setEditing(row); setForm({ dept_name: row.dept_name, dept_code: row.dept_code }); setModalOpen(true); }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editing) { await departmentsApi.update(editing.dept_id, form); toast.success('Updated!'); }
      else { await departmentsApi.create(form); toast.success('Created!'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }

  async function handleDelete(row) {
    if (!confirm(`Delete "${row.dept_name}"?`)) return;
    try { await departmentsApi.delete(row.dept_id); toast.success('Deleted!'); load(); }
    catch { toast.error('Failed to delete'); }
  }

  const columns = [
    { header: 'ID', accessor: 'dept_id' },
    { header: 'Name', accessor: 'dept_name' },
    { header: 'Code', accessor: 'dept_code' },
  ];

  return (
    <div>
      <DataTable title="Departments" columns={columns} data={data} onAdd={openAdd} onEdit={openEdit} onDelete={handleDelete} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Department' : 'Add Department'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Department Name</label>
            <input value={form.dept_name} onChange={e => setForm({...form, dept_name: e.target.value})} required
              className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Department Code</label>
            <input value={form.dept_code} onChange={e => setForm({...form, dept_code: e.target.value})} required
              className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <button type="submit" className="w-full py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium transition-colors">
            {editing ? 'Update' : 'Create'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
