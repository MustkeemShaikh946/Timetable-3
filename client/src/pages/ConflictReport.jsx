import { useState, useEffect } from 'react';
import { timetableApi } from '../api';
import { AlertCircle, AlertTriangle, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ConflictReport() {
  const [timetables, setTimetables] = useState([]);
  const [selectedTT, setSelectedTT] = useState('');
  const [violations, setViolations] = useState([]);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => { loadTT(); }, []);
  useEffect(() => { if (selectedTT) loadViolations(); }, [selectedTT]);

  async function loadTT() {
    try { const { data } = await timetableApi.getAll(); setTimetables(data); if (data.length) setSelectedTT(data[0].timetable_id); }
    catch { toast.error('Failed'); }
  }
  async function loadViolations() {
    try { const { data } = await timetableApi.getViolations(selectedTT); setViolations(data); }
    catch { toast.error('Failed to load violations'); }
  }

  const filtered = filter === 'ALL' ? violations : violations.filter(v => v.severity === filter);
  const errors = violations.filter(v => v.severity === 'ERROR').length;
  const warnings = violations.filter(v => v.severity === 'WARNING').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Conflict Report</h1>
        <select value={selectedTT} onChange={e => setSelectedTT(e.target.value)}
          className="px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
          {timetables.map(tt => <option key={tt.timetable_id} value={tt.timetable_id}>#{tt.timetable_id} — {tt.division_name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-danger/10 border border-danger/20 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle size={24} className="text-danger" />
          <div><p className="text-2xl font-bold text-danger">{errors}</p><p className="text-sm text-muted">Errors</p></div>
        </div>
        <div className="bg-warning/10 border border-warning/20 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle size={24} className="text-warning" />
          <div><p className="text-2xl font-bold text-warning">{warnings}</p><p className="text-sm text-muted">Warnings</p></div>
        </div>
      </div>

      <div className="flex gap-2">
        {['ALL','ERROR','WARNING'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ' + (filter === f ? 'bg-primary text-white' : 'bg-dark-hover text-muted')}>
            {f}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-dark-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-dark-hover/50">
              <th className="px-4 py-3 text-left font-medium text-muted">Severity</th>
              <th className="px-4 py-3 text-left font-medium text-muted">Type</th>
              <th className="px-4 py-3 text-left font-medium text-muted">Subject</th>
              <th className="px-4 py-3 text-left font-medium text-muted">Day</th>
              <th className="px-4 py-3 text-left font-medium text-muted">Slot</th>
              <th className="px-4 py-3 text-left font-medium text-muted">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-border">
            {filtered.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No violations found</td></tr>
            ) : filtered.map((v, i) => (
              <tr key={i} className="hover:bg-dark-hover/30 transition-colors">
                <td className="px-4 py-3">
                  <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (v.severity === 'ERROR' ? 'bg-danger/15 text-danger' : 'bg-warning/15 text-warning')}>{v.severity}</span>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{v.violation_type}</td>
                <td className="px-4 py-3">{v.subject_code || '—'}</td>
                <td className="px-4 py-3">{v.day_of_week || '—'}</td>
                <td className="px-4 py-3 text-muted">{v.start_time ? v.start_time + '–' + v.end_time : '—'}</td>
                <td className="px-4 py-3 text-muted max-w-xs truncate">{v.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
