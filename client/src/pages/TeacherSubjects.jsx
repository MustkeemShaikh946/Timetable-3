import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { teacherSubjectsApi, teachersApi, subjectsApi } from '../api';
import toast from 'react-hot-toast';

export default function TeacherSubjects() {
  const [data, setData] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ teacher_id:'', subject_id:'', role:'SUBJECT_INCHARGE' });

  useEffect(() => { load(); }, []);
  async function load() {
    try {
      const [ts, t, s] = await Promise.all([teacherSubjectsApi.getAll(), teachersApi.getAll(), subjectsApi.getAll()]);
      setData(ts.data); setTeachers(t.data); setSubjects(s.data);
    } catch { toast.error('Failed'); }
  }

  function openAdd() { setForm({ teacher_id: teachers[0]?.teacher_id||'', subject_id: subjects[0]?.subject_id||'', role:'SUBJECT_INCHARGE' }); setModalOpen(true); }

  async function handleSubmit(e) {
    e.preventDefault();
    try { await teacherSubjectsApi.create(form); toast.success('Assigned!'); setModalOpen(false); load(); }
    catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }

  async function handleDelete(row) {
    if (!confirm('Remove assignment?')) return;
    try { await teacherSubjectsApi.delete(row.id); toast.success('Removed!'); load(); }
    catch { toast.error('Failed'); }
  }

  const columns = [
    { header: 'Teacher', accessor: 'teacher_name' },
    { header: 'Initials', render: r => <span className="font-mono text-xs px-2 py-0.5 bg-primary/15 text-primary-light rounded">{r.initials}</span> },
    { header: 'Subject', accessor: 'subject_code' },
    { header: 'Subject Name', accessor: 'subject_name' },
    { header: 'Role', render: r => <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (r.role === 'SUBJECT_INCHARGE' ? 'bg-blue-500/15 text-blue-400' : 'bg-green-500/15 text-green-400')}>{r.role}</span> },
  ];

  const inputCls = "w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50";

  return (
    <div>
      <DataTable title="Teacher-Subject Assignments" columns={columns} data={data} onAdd={openAdd} onDelete={handleDelete} addLabel="Assign" />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Assign Teacher to Subject">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="block text-sm font-medium text-muted mb-1">Teacher</label>
            <select value={form.teacher_id} onChange={e => setForm({...form, teacher_id: e.target.value})} className={inputCls}>
              {teachers.map(t => <option key={t.teacher_id} value={t.teacher_id}>{t.name} ({t.initials})</option>)}
            </select></div>
          <div><label className="block text-sm font-medium text-muted mb-1">Subject</label>
            <select value={form.subject_id} onChange={e => setForm({...form, subject_id: e.target.value})} className={inputCls}>
              {subjects.map(s => <option key={s.subject_id} value={s.subject_id}>{s.subject_code} - {s.subject_name}</option>)}
            </select></div>
          <div><label className="block text-sm font-medium text-muted mb-1">Role</label>
            <select value={form.role} onChange={e => setForm({...form, role: e.target.value})} className={inputCls}>
              <option value="SUBJECT_INCHARGE">SUBJECT_INCHARGE</option>
              <option value="PRACTICAL_INCHARGE">PRACTICAL_INCHARGE</option>
            </select></div>
          <button type="submit" className="w-full py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium">Assign</button>
        </form>
      </Modal>
    </div>
  );
}
