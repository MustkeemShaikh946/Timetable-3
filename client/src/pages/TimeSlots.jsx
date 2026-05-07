import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { timeslotsApi } from '../api';
import toast from 'react-hot-toast';

export default function TimeSlots() {
  const [data, setData] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ start_time:'', end_time:'', slot_type:'LECTURE', slot_order:1 });

  useEffect(() => { load(); }, []);
  async function load() { try { const r = await timeslotsApi.getAll(); setData(r.data); } catch { toast.error('Failed'); } }

  function openAdd() { setEditing(null); setForm({ start_time:'', end_time:'', slot_type:'LECTURE', slot_order: data.length+1 }); setModalOpen(true); }
  function openEdit(row) { setEditing(row); setForm({ start_time:row.start_time, end_time:row.end_time, slot_type:row.slot_type, slot_order:row.slot_order }); setModalOpen(true); }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editing) { await timeslotsApi.update(editing.slot_id, form); toast.success('Updated!'); }
      else { await timeslotsApi.create(form); toast.success('Created!'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }

  async function handleDelete(row) {
    if (!confirm('Delete this slot?')) return;
    try { await timeslotsApi.delete(row.slot_id); toast.success('Deleted!'); load(); }
    catch { toast.error('Failed'); }
  }

  const columns = [
    { header: 'Order', accessor: 'slot_order' },
    { header: 'Start', accessor: 'start_time' },
    { header: 'End', accessor: 'end_time' },
    { header: 'Type', render: r => <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (r.slot_type === 'BREAK' ? 'bg-amber-500/15 text-amber-400' : 'bg-blue-500/15 text-blue-400')}>{r.slot_type}</span> },
  ];

  return (
    <div>
      <DataTable title="Time Slots" columns={columns} data={data} onAdd={openAdd} onEdit={openEdit} onDelete={handleDelete} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Time Slot' : 'Add Time Slot'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium text-muted mb-1">Start Time</label>
              <input value={form.start_time} onChange={e => setForm({...form, start_time: e.target.value})} required placeholder="09:15" className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
            <div><label className="block text-sm font-medium text-muted mb-1">End Time</label>
              <input value={form.end_time} onChange={e => setForm({...form, end_time: e.target.value})} required placeholder="10:15" className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium text-muted mb-1">Type</label>
              <select value={form.slot_type} onChange={e => setForm({...form, slot_type: e.target.value})} className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="LECTURE">LECTURE</option><option value="BREAK">BREAK</option></select></div>
            <div><label className="block text-sm font-medium text-muted mb-1">Slot Order</label>
              <input type="number" min="1" value={form.slot_order} onChange={e => setForm({...form, slot_order: parseInt(e.target.value)||1})} className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          </div>
          <button type="submit" className="w-full py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium">{editing ? 'Update' : 'Create'}</button>
        </form>
      </Modal>
    </div>
  );
}
