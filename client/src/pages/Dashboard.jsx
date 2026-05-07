import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { subjectsApi, teachersApi, roomsApi, timetableApi } from '../api';
import { BookOpen, Users, School, CalendarDays, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState({ subjects: 0, teachers: 0, rooms: 0, timetables: 0 });
  const [recentTimetables, setRecentTimetables] = useState([]);
  const [staffSchedule, setStaffSchedule] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      if (isAdmin) {
        const [subs, teach, rm, tt] = await Promise.all([
          subjectsApi.getAll(), teachersApi.getAll(), roomsApi.getAll(), timetableApi.getAll(),
        ]);
        setStats({
          subjects: subs.data.length,
          teachers: teach.data.length,
          rooms: rm.data.length,
          timetables: tt.data.length,
        });
        setRecentTimetables(tt.data.slice(0, 5));
      } else if (user?.teacher_id) {
        const { data } = await timetableApi.getStaffTimetable(user.teacher_id);
        setStaffSchedule(data);
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
    }
  }

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {user?.name}</h1>
          <p className="text-muted mt-1">Your weekly teaching schedule</p>
        </div>
        {staffSchedule.length === 0 ? (
          <div className="bg-dark-card border border-dark-border rounded-2xl p-12 text-center">
            <CalendarDays size={48} className="mx-auto text-muted mb-3" />
            <p className="text-muted">No published timetable found for you yet.</p>
          </div>
        ) : (
          <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-dark-hover/50">
                    <th className="px-4 py-3 text-left font-medium text-muted">Day</th>
                    <th className="px-4 py-3 text-left font-medium text-muted">Time</th>
                    <th className="px-4 py-3 text-left font-medium text-muted">Subject</th>
                    <th className="px-4 py-3 text-left font-medium text-muted">Room</th>
                    <th className="px-4 py-3 text-left font-medium text-muted">Division</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-border">
                  {staffSchedule.map((entry, i) => (
                    <tr key={i} className="hover:bg-dark-hover/30 transition-colors">
                      <td className="px-4 py-3 font-medium">{entry.day_of_week}</td>
                      <td className="px-4 py-3 text-muted">{entry.start_time} – {entry.end_time}</td>
                      <td className="px-4 py-3">{entry.subject_code || '—'}</td>
                      <td className="px-4 py-3 text-muted">{entry.room_name || '—'}</td>
                      <td className="px-4 py-3 text-muted">{entry.division_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  const cards = [
    { label: 'Subjects', value: stats.subjects, icon: BookOpen, color: 'from-violet-500 to-purple-600', link: '/subjects' },
    { label: 'Teachers', value: stats.teachers, icon: Users, color: 'from-cyan-500 to-blue-600', link: '/teachers' },
    { label: 'Rooms', value: stats.rooms, icon: School, color: 'from-emerald-500 to-green-600', link: '/rooms' },
    { label: 'Timetables', value: stats.timetables, icon: CalendarDays, color: 'from-amber-500 to-orange-600', link: '/timetables' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted mt-1">Welcome back, {user?.name}</p>
        </div>
        <Link
          to="/generate"
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white rounded-xl font-medium text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all duration-300"
        >
          Generate Timetable <ArrowRight size={16} />
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color, link }) => (
          <Link key={label} to={link} className="group">
            <div className="bg-dark-card border border-dark-border rounded-2xl p-5 hover:border-primary/30 transition-all duration-300 group-hover:shadow-lg group-hover:shadow-primary/5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted text-sm">{label}</p>
                  <p className="text-3xl font-bold mt-1">{value}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
                  <Icon size={22} className="text-white" />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Timetables */}
      <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-dark-border flex items-center justify-between">
          <h2 className="font-semibold">Recent Timetables</h2>
          <Link to="/timetables" className="text-sm text-primary-light hover:underline">View All</Link>
        </div>
        {recentTimetables.length === 0 ? (
          <div className="p-8 text-center text-muted">No timetables generated yet</div>
        ) : (
          <div className="divide-y divide-dark-border">
            {recentTimetables.map(tt => (
              <Link key={tt.timetable_id} to={`/timetable/${tt.timetable_id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-dark-hover/30 transition-colors">
                <div>
                  <p className="font-medium">{tt.division_name}</p>
                  <p className="text-sm text-muted">{tt.year_label} • {new Date(tt.generated_at).toLocaleDateString()}</p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  tt.status === 'PUBLISHED' ? 'bg-success/15 text-success' : 'bg-accent/15 text-accent'
                }`}>
                  {tt.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
