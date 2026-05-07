import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { divisionsApi, batchesApi, academicYearsApi, departmentsApi } from '../api';
import toast from 'react-hot-toast';

export default function Divisions() {
  const [divs, setDivs] = useState([]);
  const [batches, setBatches] = useState([]);
  const [years, setYears] = useState([]);
  const [depts, setDepts] = useState([]);
  const [tab, setTab] = useState('divisions');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [divForm, setDivForm] = useState({ division_name:'', year_id:'', dept_id:'', strength:0 });
  const [batchForm, setBatchForm] = useState({ batch_name:'', division_id:'', strength:0 });

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    try {
      const [d, b, y, dp] = await Promise.all([divisionsApi.getAll(), batchesApi.getAll(), academicYearsApi.getAll(), departmentsApi.getAll()]);
      setDivs(d.data); setBatches(b.data); setYears(y.data); setDepts(dp.data);
    } catch { toast.error('Failed to load'); }
  }

  // Division CRUD
  function openAddDiv() { setEditing(null); setDivForm({ division_name:'', year_id:years[0]?.year_id||'', dept_id:depts[0]?.dept_id||'', strength:0 }); setTab('divisions'); setModalOpen(true); }
  function openEditDiv(row) { setEditing(row); setDivForm({ division_name:row.division_name, year_id:row.year_id, dept_id:row.dept_id, strength:row.strength }); setTab('divisions'); setModalOpen(true); }
  async function submitDiv(e) {
    e.preventDefault();
    try {
      if (editing) { await divisionsApi.update(editing.division_id, divForm); toast.success('Updated!'); }
      else { await divisionsApi.create(divForm); toast.success('Created!'); }
      setModalOpen(false); loadAll();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }
  async function deleteDiv(row) { if (!confirm('Delete?')) return; try { await divisionsApi.delete(row.division_id); toast.success('Deleted!'); loadAll(); } catch { toast.error('Failed'); } }

  // Batch CRUD
  function openAddBatch() { setEditing(null); setBatchForm({ batch_name:'', division_id:divs[0]?.division_id||'', strength:0 }); setTab('batches'); setModalOpen(true); }
  function openEditBatch(row) { setEditing(row); setBatchForm({ batch_name:row.batch_name, division_id:row.division_id, strength:row.strength }); setTab('batches'); setModalOpen(true); }
  async function submitBatch(e) {
    e.preventDefault();
    try {
      if (editing) { await batchesApi.update(editing.batch_id, batchForm); toast.success('Updated!'); }
      else { await batchesApi.create(batchForm); toast.success('Created!'); }
      setModalOpen(false); loadAll();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }
  async function deleteBatch(row) { if (!confirm('Delete?')) return; try { await batchesApi.delete(row.batch_id); toast.success('Deleted!'); loadAll(); } catch { toast.error('Failed'); } }

  const divCols = [
    { header: 'Name', accessor: 'division_name' },
    { header: 'Year', accessor: 'year_label' },
    { header: 'Department', accessor: 'dept_name' },
    { header: 'Strength', accessor: 'strength' },
  ];
  const batchCols = [
    { header: 'Batch', accessor: 'batch_name' },
    { header: 'Division', accessor: 'division_name' },
    { header: 'Strength', accessor: 'strength' },
  ];

  const inputCls = "w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50";

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button onClick={() => setTab('divisions')} className={'px-4 py-2 rounded-lg text-sm font-medium transition-colors ' + (tab === 'divisions' ? 'bg-primary text-white' : 'bg-dark-hover text-muted')}>Divisions</button>
        <button onClick={() => setTab('batches')} className={'px-4 py-2 rounded-lg text-sm font-medium transition-colors ' + (tab === 'batches' ? 'bg-primary text-white' : 'bg-dark-hover text-muted')}>Batches</button>
      </div>
      {tab === 'divisions' ? (
        <DataTable title="Divisions" columns={divCols} data={divs} onAdd={openAddDiv} onEdit={openEditDiv} onDelete={deleteDiv} />
      ) : (
        <DataTable title="Batches" columns={batchCols} data={batches} onAdd={openAddBatch} onEdit={openEditBatch} onDelete={deleteBatch} />
      )}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit' : 'Add'}>
        {tab === 'divisions' ? (
          <form onSubmit={submitDiv} className="space-y-4">
            <div><label className="block text-sm font-medium text-muted mb-1">Division Name</label><input value={divForm.division_name} onChange={e => setDivForm({...divForm, division_name: e.target.value})} required className={inputCls} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-sm font-medium text-muted mb-1">Academic Year</label><select value={divForm.year_id} onChange={e => setDivForm({...divForm, year_id: e.target.value})} className={inputCls}>{years.map(y => <option key={y.year_id} value={y.year_id}>{y.label}</option>)}</select></div>
              <div><label className="block text-sm font-medium text-muted mb-1">Department</label><select value={divForm.dept_id} onChange={e => setDivForm({...divForm, dept_id: e.target.value})} className={inputCls}>{depts.map(d => <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>)}</select></div>
            </div>
            <div><label className="block text-sm font-medium text-muted mb-1">Strength</label><input type="number" min="0" value={divForm.strength} onChange={e => setDivForm({...divForm, strength: parseInt(e.target.value)||0})} className={inputCls} /></div>
            <button type="submit" className="w-full py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium">{editing ? 'Update' : 'Create'}</button>
          </form>
        ) : (
          <form onSubmit={submitBatch} className="space-y-4">
            <div><label className="block text-sm font-medium text-muted mb-1">Batch Name</label><input value={batchForm.batch_name} onChange={e => setBatchForm({...batchForm, batch_name: e.target.value})} required className={inputCls} /></div>
            <div><label className="block text-sm font-medium text-muted mb-1">Division</label><select value={batchForm.division_id} onChange={e => setBatchForm({...batchForm, division_id: e.target.value})} className={inputCls}>{divs.map(d => <option key={d.division_id} value={d.division_id}>{d.division_name}</option>)}</select></div>
            <div><label className="block text-sm font-medium text-muted mb-1">Strength</label><input type="number" min="0" value={batchForm.strength} onChange={e => setBatchForm({...batchForm, strength: parseInt(e.target.value)||0})} className={inputCls} /></div>
            <button type="submit" className="w-full py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium">{editing ? 'Update' : 'Create'}</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
