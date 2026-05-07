import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, BookOpen, Users, School, Clock, Layers,
  CalendarDays, UserCog, Settings, AlertTriangle, GraduationCap,
  Building2, ClipboardList, X
} from 'lucide-react';

const adminLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/departments', icon: Building2, label: 'Departments' },
  { to: '/academic-years', icon: CalendarDays, label: 'Academic Years' },
  { to: '/subjects', icon: BookOpen, label: 'Subjects' },
  { to: '/teachers', icon: GraduationCap, label: 'Teachers' },
  { to: '/rooms', icon: School, label: 'Rooms' },
  { to: '/timeslots', icon: Clock, label: 'Time Slots' },
  { to: '/divisions', icon: Layers, label: 'Divisions & Batches' },
  { to: '/teacher-subjects', icon: ClipboardList, label: 'Teacher Assignments' },
  { to: '/teacher-availability', icon: Settings, label: 'Teacher Availability' },
  { to: '/staff-accounts', icon: UserCog, label: 'Staff Accounts' },
  { to: '/generate', icon: CalendarDays, label: 'Generate Timetable' },
  { to: '/timetables', icon: CalendarDays, label: 'View Timetables' },
  { to: '/conflicts', icon: AlertTriangle, label: 'Conflict Report' },
];

const staffLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/my-timetable', icon: CalendarDays, label: 'My Timetable' },
];

export default function Sidebar({ isOpen, onClose }) {
  const { isAdmin } = useAuth();
  const links = isAdmin ? adminLinks : staffLinks;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />
      )}
      <aside className={`
        no-print fixed top-0 left-0 h-full z-50 w-64 bg-dark-card border-r border-dark-border
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:static lg:z-auto
      `}>
        <div className="flex items-center justify-between h-16 px-4 border-b border-dark-border lg:hidden">
          <span className="text-lg font-semibold text-primary-light">Menu</span>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-dark-hover text-muted">
            <X size={18} />
          </button>
        </div>
        <nav className="p-3 space-y-1 overflow-y-auto h-[calc(100%-4rem)] lg:h-full lg:pt-20">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                ${isActive
                  ? 'bg-primary/15 text-primary-light shadow-sm shadow-primary/10'
                  : 'text-muted hover:bg-dark-hover hover:text-white'
                }
              `}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
