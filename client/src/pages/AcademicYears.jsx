import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { academicYearsApi } from '../api';
import toast from 'react-hot-toast';

export default function AcademicYears() {
  const [data, setData] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ label: '', start_date: '', end_date: '', semester: '' });

  useEffect(() => { load(); }, []);

  async function load() {
    try { const { data } = await academicYearsApi.getAll(); setData(data); }
    catch { toast.error('Failed to load'); }
  }

  function openAdd() { setEditing(null); setForm({ label: '', start_date: '', end_date: '', semester: '' }); setModalOpen(true); }
  function openEdit(row) {
    setEditing(row);
    setForm({
      label: row.label,
      start_date: row.start_date?.split('T')[0] || '',
      end_date: row.end_date?.split('T')[0] || '',
      semester: row.semester,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editing) { await academicYearsApi.update(editing.year_id, form); toast.success('Updated!'); }
      else { await academicYearsApi.create(form); toast.success('Created!'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }

  async function handleDelete(row) {
    if (!confirm(`Delete "${row.label}"?`)) return;
    try { await academicYearsApi.delete(row.year_id); toast.success('Deleted!'); load(); }
    catch { toast.error('Failed to delete'); }
  }

  const columns = [
    { header: 'ID', accessor: 'year_id' },
    { header: 'Label', accessor: 'label' },
    { header: 'Start Date', render: r => r.start_date?.split('T')[0] },
    { header: 'End Date', render: r => r.end_date?.split('T')[0] },
    { header: 'Semester', accessor: 'semester' },
  ];

  return (
    <div>
      <DataTable title="Academic Years" columns={columns} data={data} onAdd={openAdd} onEdit={openEdit} onDelete={handleDelete} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Academic Year' : 'Add Academic Year'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Label</label>
            <input value={form.label} onChange={e => setForm({...form, label: e.target.value})} required placeholder="2025-26"
              className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-muted mb-1">Start Date</label>
              <input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} required
                className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted mb-1">End Date</label>
              <input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} required
                className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Semester</label>
            <input value={form.semester} onChange={e => setForm({...form, semester: e.target.value})} required placeholder="II"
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
