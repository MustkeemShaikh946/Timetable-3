import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { timetableApi } from '../api';
import { Eye, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function TimetableList() {
  const [data, setData] = useState([]);
  useEffect(() => { load(); }, []);
  async function load() { try { const r = await timetableApi.getAll(); setData(r.data); } catch { toast.error('Failed'); } }
  async function handleDelete(id) {
    if (!confirm('Delete this timetable?')) return;
    try { await timetableApi.delete(id); toast.success('Deleted!'); load(); }
    catch { toast.error('Failed'); }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Timetables</h1>
      {data.length === 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-2xl p-12 text-center text-muted">No timetables generated yet</div>
      ) : (
        <div className="grid gap-3">
          {data.map(tt => (
            <div key={tt.timetable_id} className="bg-dark-card border border-dark-border rounded-xl p-4 flex items-center justify-between hover:border-primary/30 transition-all">
              <div>
                <p className="font-medium">{tt.division_name}</p>
                <p className="text-sm text-muted">{tt.year_label} • Generated {new Date(tt.generated_at).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={'text-xs px-2.5 py-1 rounded-full font-medium ' + (tt.status === 'PUBLISHED' ? 'bg-success/15 text-success' : 'bg-accent/15 text-accent')}>{tt.status}</span>
                <Link to={'/timetable/' + tt.timetable_id} className="p-2 rounded-lg hover:bg-primary/15 text-muted hover:text-primary-light transition-all"><Eye size={16} /></Link>
                <button onClick={() => handleDelete(tt.timetable_id)} className="p-2 rounded-lg hover:bg-danger/15 text-muted hover:text-danger transition-all"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
