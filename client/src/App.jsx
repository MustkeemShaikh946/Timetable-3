import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Departments from './pages/Departments';
import AcademicYears from './pages/AcademicYears';
import Subjects from './pages/Subjects';
import Teachers from './pages/Teachers';
import Rooms from './pages/Rooms';
import TimeSlots from './pages/TimeSlots';
import Divisions from './pages/Divisions';
import TeacherSubjects from './pages/TeacherSubjects';
import TeacherAvailability from './pages/TeacherAvailability';
import StaffAccounts from './pages/StaffAccounts';
import TimetableGenerator from './pages/TimetableGenerator';
import TimetableList from './pages/TimetableList';
import TimetableView from './pages/TimetableView';
import ConflictReport from './pages/ConflictReport';

function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="flex min-h-screen">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-h-screen lg:ml-0">
        <Header onToggleSidebar={() => setSidebarOpen(o => !o)} />
        <main className="flex-1 p-4 sm:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155' },
            success: { iconTheme: { primary: '#10b981', secondary: '#1e293b' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#1e293b' } },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
          <Route path="/departments" element={<ProtectedRoute adminOnly><AppLayout><Departments /></AppLayout></ProtectedRoute>} />
          <Route path="/academic-years" element={<ProtectedRoute adminOnly><AppLayout><AcademicYears /></AppLayout></ProtectedRoute>} />
          <Route path="/subjects" element={<ProtectedRoute adminOnly><AppLayout><Subjects /></AppLayout></ProtectedRoute>} />
          <Route path="/teachers" element={<ProtectedRoute adminOnly><AppLayout><Teachers /></AppLayout></ProtectedRoute>} />
          <Route path="/rooms" element={<ProtectedRoute adminOnly><AppLayout><Rooms /></AppLayout></ProtectedRoute>} />
          <Route path="/timeslots" element={<ProtectedRoute adminOnly><AppLayout><TimeSlots /></AppLayout></ProtectedRoute>} />
          <Route path="/divisions" element={<ProtectedRoute adminOnly><AppLayout><Divisions /></AppLayout></ProtectedRoute>} />
          <Route path="/teacher-subjects" element={<ProtectedRoute adminOnly><AppLayout><TeacherSubjects /></AppLayout></ProtectedRoute>} />
          <Route path="/teacher-availability" element={<ProtectedRoute adminOnly><AppLayout><TeacherAvailability /></AppLayout></ProtectedRoute>} />
          <Route path="/staff-accounts" element={<ProtectedRoute adminOnly><AppLayout><StaffAccounts /></AppLayout></ProtectedRoute>} />
          <Route path="/generate" element={<ProtectedRoute adminOnly><AppLayout><TimetableGenerator /></AppLayout></ProtectedRoute>} />
          <Route path="/timetables" element={<ProtectedRoute><AppLayout><TimetableList /></AppLayout></ProtectedRoute>} />
          <Route path="/timetable/:id" element={<ProtectedRoute><AppLayout><TimetableView /></AppLayout></ProtectedRoute>} />
          <Route path="/conflicts" element={<ProtectedRoute adminOnly><AppLayout><ConflictReport /></AppLayout></ProtectedRoute>} />
          <Route path="/my-timetable" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
