import { useState, useEffect } from 'react';
import { teacherAvailabilityApi, teachersApi, timeslotsApi } from '../api';
import toast from 'react-hot-toast';

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export default function TeacherAvailability() {
  const [teachers, setTeachers] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState('');
  const [avail, setAvail] = useState({});

  useEffect(() => { loadBase(); }, []);
  useEffect(() => { if (selected) loadAvail(); }, [selected]);

  async function loadBase() {
    try {
      const [t, s] = await Promise.all([teachersApi.getAll(), timeslotsApi.getAll()]);
      setTeachers(t.data); setSlots(s.data);
      if (t.data.length) setSelected(String(t.data[0].teacher_id));
    } catch { toast.error('Failed'); }
  }

  async function loadAvail() {
    try {
      const { data } = await teacherAvailabilityApi.getAll({ teacher_id: selected });
      const map = {};
      data.forEach(a => { map[a.day_of_week + '_' + a.slot_id] = a.is_available; });
      setAvail(map);
    } catch { toast.error('Failed to load availability'); }
  }

  async function toggle(day, slotId) {
    const key = day + '_' + slotId;
    const current = avail[key] !== false;
    try {
      await teacherAvailabilityApi.toggle({ teacher_id: parseInt(selected), day_of_week: day, slot_id: slotId, is_available: !current });
      setAvail(prev => ({ ...prev, [key]: !current }));
      toast.success(current ? 'Marked unavailable' : 'Marked available');
    } catch { toast.error('Failed'); }
  }

  const lectureSlots = slots.filter(s => s.slot_type === 'LECTURE');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Teacher Availability</h2>
        <select value={selected} onChange={e => setSelected(e.target.value)}
          className="px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
          {teachers.map(t => <option key={t.teacher_id} value={t.teacher_id}>{t.name} ({t.initials})</option>)}
        </select>
      </div>
      <p className="text-sm text-muted">Click a cell to toggle unavailable (red = unavailable)</p>
      <div className="overflow-x-auto rounded-xl border border-dark-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-dark-hover/50">
              <th className="px-4 py-3 text-left font-medium text-muted">Slot</th>
              {DAYS.map(d => <th key={d} className="px-4 py-3 text-center font-medium text-muted">{d.slice(0,3)}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-border">
            {lectureSlots.map(slot => (
              <tr key={slot.slot_id}>
                <td className="px-4 py-3 text-muted whitespace-nowrap">{slot.start_time} – {slot.end_time}</td>
                {DAYS.map(day => {
                  const key = day + '_' + slot.slot_id;
                  const isAvail = avail[key] !== false;
                  return (
                    <td key={day} className="px-2 py-2 text-center">
                      <button onClick={() => toggle(day, slot.slot_id)}
                        className={'w-full py-3 rounded-lg text-xs font-medium transition-all duration-200 ' +
                          (isAvail ? 'bg-success/15 text-success hover:bg-success/25' : 'bg-danger/15 text-danger hover:bg-danger/25')}>
                        {isAvail ? '✓' : '✕'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
