import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { subjectsApi, departmentsApi } from '../api';
import toast from 'react-hot-toast';

export default function Subjects() {
  const [data, setData] = useState([]);
  const [depts, setDepts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ subject_name:'', subject_code:'', subject_type:'THEORY', lectures_per_week:0, practicals_per_week:0, dept_id:'' });

  useEffect(() => { load(); loadDepts(); }, []);

  async function load() {
    try { const { data } = await subjectsApi.getAll(); setData(data); }
    catch { toast.error('Failed to load'); }
  }
  async function loadDepts() {
    try { const { data } = await departmentsApi.getAll(); setDepts(data); }
    catch {}
  }

  function openAdd() {
    setEditing(null);
    setForm({ subject_name:'', subject_code:'', subject_type:'THEORY', lectures_per_week:0, practicals_per_week:0, dept_id: depts[0]?.dept_id || '' });
    setModalOpen(true);
  }
  function openEdit(row) {
    setEditing(row);
    setForm({ subject_name: row.subject_name, subject_code: row.subject_code, subject_type: row.subject_type, lectures_per_week: row.lectures_per_week, practicals_per_week: row.practicals_per_week, dept_id: row.dept_id });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editing) { await subjectsApi.update(editing.subject_id, form); toast.success('Updated!'); }
      else { await subjectsApi.create(form); toast.success('Created!'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }

  async function handleDelete(row) {
    if (!confirm(`Delete "${row.subject_name}"?`)) return;
    try { await subjectsApi.delete(row.subject_id); toast.success('Deleted!'); load(); }
    catch { toast.error('Failed to delete'); }
  }

  const typeColors = { THEORY: 'bg-blue-500/15 text-blue-400', LAB: 'bg-green-500/15 text-green-400', TUTORIAL: 'bg-purple-500/15 text-purple-400', ELECTIVE: 'bg-amber-500/15 text-amber-400' };

  const columns = [
    { header: 'Code', accessor: 'subject_code', render: r => <span className="font-mono font-medium">{r.subject_code}</span> },
    { header: 'Name', accessor: 'subject_name' },
    { header: 'Type', render: r => <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[r.subject_type]}`}>{r.subject_type}</span> },
    { header: 'Lec/wk', accessor: 'lectures_per_week' },
    { header: 'Prac/wk', accessor: 'practicals_per_week' },
  ];

  return (
    <div>
      <DataTable title="Subjects" columns={columns} data={data} onAdd={openAdd} onEdit={openEdit} onDelete={handleDelete} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Subject' : 'Add Subject'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-muted mb-1">Subject Code</label>
              <input value={form.subject_code} onChange={e => setForm({...form, subject_code: e.target.value})} required
                className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted mb-1">Type</label>
              <select value={form.subject_type} onChange={e => setForm({...form, subject_type: e.target.value})}
                className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="THEORY">THEORY</option>
                <option value="LAB">LAB</option>
                <option value="TUTORIAL">TUTORIAL</option>
                <option value="ELECTIVE">ELECTIVE</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Subject Name</label>
            <input value={form.subject_name} onChange={e => setForm({...form, subject_name: e.target.value})} required
              className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-muted mb-1">Lectures/week</label>
              <input type="number" min="0" value={form.lectures_per_week} onChange={e => setForm({...form, lectures_per_week: parseInt(e.target.value)||0})}
                className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted mb-1">Practicals/week</label>
              <input type="number" min="0" value={form.practicals_per_week} onChange={e => setForm({...form, practicals_per_week: parseInt(e.target.value)||0})}
                className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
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
