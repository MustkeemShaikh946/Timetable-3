import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { roomsApi, departmentsApi } from '../api';
import toast from 'react-hot-toast';

export default function Rooms() {
  const [data, setData] = useState([]);
  const [depts, setDepts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ room_name:'', room_type:'CLASSROOM', capacity:0, dept_id:'' });

  useEffect(() => { load(); loadDepts(); }, []);
  async function load() { try { const r = await roomsApi.getAll(); setData(r.data); } catch { toast.error('Failed'); } }
  async function loadDepts() { try { const r = await departmentsApi.getAll(); setDepts(r.data); } catch {} }

  function openAdd() { setEditing(null); setForm({ room_name:'', room_type:'CLASSROOM', capacity:0, dept_id:'' }); setModalOpen(true); }
  function openEdit(row) { setEditing(row); setForm({ room_name:row.room_name, room_type:row.room_type, capacity:row.capacity, dept_id:row.dept_id||'' }); setModalOpen(true); }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editing) { await roomsApi.update(editing.room_id, form); toast.success('Updated!'); }
      else { await roomsApi.create(form); toast.success('Created!'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  }

  async function handleDelete(row) {
    if (!confirm('Delete "' + row.room_name + '"?')) return;
    try { await roomsApi.delete(row.room_id); toast.success('Deleted!'); load(); }
    catch { toast.error('Failed'); }
  }

  const columns = [
    { header: 'Room Name', accessor: 'room_name' },
    { header: 'Type', render: r => <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (r.room_type === 'LAB' ? 'bg-green-500/15 text-green-400' : 'bg-blue-500/15 text-blue-400')}>{r.room_type}</span> },
    { header: 'Capacity', accessor: 'capacity' },
  ];

  return (
    <div>
      <DataTable title="Rooms" columns={columns} data={data} onAdd={openAdd} onEdit={openEdit} onDelete={handleDelete} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Room' : 'Add Room'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="block text-sm font-medium text-muted mb-1">Room Name</label>
            <input value={form.room_name} onChange={e => setForm({...form, room_name: e.target.value})} required className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium text-muted mb-1">Type</label>
              <select value={form.room_type} onChange={e => setForm({...form, room_type: e.target.value})} className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="CLASSROOM">CLASSROOM</option><option value="LAB">LAB</option></select></div>
            <div><label className="block text-sm font-medium text-muted mb-1">Capacity</label>
              <input type="number" min="0" value={form.capacity} onChange={e => setForm({...form, capacity: parseInt(e.target.value)||0})} className="w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          </div>
          <button type="submit" className="w-full py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium">{editing ? 'Update' : 'Create'}</button>
        </form>
      </Modal>
    </div>
  );
}
