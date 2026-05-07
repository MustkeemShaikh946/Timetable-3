import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { timetableApi } from '../api';
import { Printer, Download } from 'lucide-react';
import toast from 'react-hot-toast';

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export default function TimetableView() {
  const { id } = useParams();
  const [grid, setGrid] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (id) loadGrid(); }, [id]);

  async function loadGrid() {
    setLoading(true);
    try { const { data } = await timetableApi.getGrid(id); setGrid(data); }
    catch { toast.error('Failed to load timetable'); }
    finally { setLoading(false); }
  }

  if (loading) return <div className="flex items-center justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent" /></div>;
  if (!grid) return <div className="text-center py-20 text-muted">Timetable not found</div>;

  const { timetable: tt, entries, timeSlots, legend } = grid;

  // Build grid structure: { day: { slot_order: [entries] } }
  const gridData = {};
  DAYS.forEach(d => { gridData[d] = {}; });
  entries.forEach(e => {
    if (!gridData[e.day_of_week]) gridData[e.day_of_week] = {};
    if (!gridData[e.day_of_week][e.slot_order]) gridData[e.day_of_week][e.slot_order] = [];
    gridData[e.day_of_week][e.slot_order].push(e);
  });

  function renderCell(entries) {
    if (!entries || entries.length === 0) return <span className="text-muted/40">—</span>;
    const entry = entries[0];
    if (entry.entry_type === 'BREAK') return null; // handled separately
    if (entry.entry_type === 'FREE') return <span className="text-muted/40">FREE</span>;

    if (entry.is_lab) {
      return (
        <div className="space-y-0.5">
          {entries.map((e, i) => (
            <div key={i} className="text-[10px] leading-tight">
              <span className="font-semibold">{e.batches?.join(',')}-{e.subject_code}</span>
              <span className="text-muted ml-1">{e.teacher_initials}</span>
              <span className="text-muted/60 ml-1">{e.room_name}</span>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="text-center">
        <div className="font-semibold text-xs">{entry.subject_code}</div>
        <div className="text-[10px] text-muted">{entry.teacher_initials}</div>
        <div className="text-[10px] text-muted/60">{entry.room_name}</div>
      </div>
    );
  }

  function getCellBg(entries) {
    if (!entries || entries.length === 0) return '';
    const e = entries[0];
    if (e.display_color) return e.display_color;
    if (e.is_lab) return '#ede9fe';
    return '';
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Timetable View</h1>
          <span className={'text-xs px-2.5 py-1 rounded-full font-medium ' + (tt.status === 'PUBLISHED' ? 'bg-success/15 text-success' : 'bg-accent/15 text-accent')}>{tt.status}</span>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-dark-hover text-muted hover:text-white rounded-lg text-sm transition-colors">
            <Printer size={16} /> Print
          </button>
        </div>
      </div>

      {/* Timetable grid */}
      <div className="bg-white text-black rounded-2xl overflow-hidden shadow-xl print:shadow-none print:rounded-none" id="timetable-print">
        {/* Header */}
        <div className="text-center py-3 border-b-2 border-black px-4">
          <p className="text-[10px] font-medium">Shivaji University, Kolhapur</p>
          <p className="text-xs font-bold uppercase">Department of {tt.dept_name}</p>
          <div className="flex justify-between items-center mt-1 text-[10px]">
            <span>{tt.division_name} | Semester {tt.semester} | {tt.year_label}</span>
            <span>w.e.f. {tt.effective_from ? new Date(tt.effective_from).toLocaleDateString() : '—'}</span>
          </div>
        </div>

        {/* Grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-2 py-2 font-semibold w-20">Time</th>
                {DAYS.map(d => <th key={d} className="border border-gray-300 px-2 py-2 font-semibold">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map(slot => {
                if (slot.slot_type === 'BREAK') {
                  return (
                    <tr key={slot.slot_id} className="bg-gray-200">
                      <td className="border border-gray-300 px-2 py-1 text-center text-[10px] text-gray-500">{slot.start_time}–{slot.end_time}</td>
                      <td colSpan={6} className="border border-gray-300 px-2 py-2 text-center font-bold text-gray-500">
                        {slot.slot_order === 3 ? 'TEA BREAK' : 'LUNCH BREAK'}
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={slot.slot_id}>
                    <td className="border border-gray-300 px-2 py-1 text-center text-[10px] text-gray-500 whitespace-nowrap">
                      {slot.start_time}–{slot.end_time}
                    </td>
                    {DAYS.map(day => {
                      const cellEntries = gridData[day]?.[slot.slot_order] || [];
                      const bg = getCellBg(cellEntries);
                      return (
                        <td key={day} className="border border-gray-300 px-1 py-1 text-center min-w-[90px]"
                          style={bg ? { backgroundColor: bg } : {}}>
                          {renderCell(cellEntries)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        {legend && legend.length > 0 && (
          <div className="border-t-2 border-black p-3">
            <table className="w-full text-[10px] border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-2 py-1 text-left">Subject</th>
                  <th className="border border-gray-300 px-2 py-1">Code</th>
                  <th className="border border-gray-300 px-2 py-1">Subject Incharge</th>
                  <th className="border border-gray-300 px-2 py-1">Practical Incharge</th>
                </tr>
              </thead>
              <tbody>
                {legend.map((l, i) => (
                  <tr key={i}>
                    <td className="border border-gray-300 px-2 py-1">{l.subject_name}</td>
                    <td className="border border-gray-300 px-2 py-1 text-center font-mono">{l.subject_code}</td>
                    <td className="border border-gray-300 px-2 py-1 text-center">{l.subject_incharge || '—'}</td>
                    <td className="border border-gray-300 px-2 py-1 text-center">{l.practical_incharge || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Signatures */}
        <div className="border-t-2 border-black p-4">
          <div className="flex justify-between text-[10px] font-medium mt-8">
            <span>Time-Table Incharge</span>
            <span>Head of Department</span>
            <span>DEAN, SETM</span>
            <span>Principal</span>
          </div>
        </div>
      </div>
    </div>
  );
}
