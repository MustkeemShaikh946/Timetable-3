import { useAuth } from '../context/AuthContext';
import { LogOut, Shield, User, Menu } from 'lucide-react';

export default function Header({ onToggleSidebar }) {
  const { user, logout } = useAuth();

  return (
    <header className="no-print h-16 bg-dark-card border-b border-dark-border flex items-center justify-between px-6 sticky top-0 z-40 backdrop-blur-md bg-opacity-90">
      <div className="flex items-center gap-4">
        <button onClick={onToggleSidebar} className="lg:hidden p-2 rounded-lg hover:bg-dark-hover text-muted transition-colors">
          <Menu size={20} />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <span className="text-white font-bold text-sm">TG</span>
          </div>
          <h1 className="text-lg font-semibold bg-gradient-to-r from-primary-light to-secondary bg-clip-text text-transparent hidden sm:block">
            TimetableGenerator
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-dark-hover flex items-center justify-center">
            <User size={16} className="text-muted" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium">{user?.name}</p>
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
              user?.role === 'ADMIN'
                ? 'bg-primary/20 text-primary-light'
                : 'bg-secondary/20 text-secondary'
            }`}>
              <Shield size={10} />
              {user?.role}
            </span>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted hover:text-danger hover:bg-danger/10 transition-all duration-200"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
