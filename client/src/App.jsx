import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import ChangePassword from './pages/ChangePassword.jsx';
import NotFound from './pages/NotFound.jsx';
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const Students = lazy(() => import('./pages/admin/Students.jsx'));
const Placements = lazy(() => import('./pages/admin/Placements.jsx'));
const Bills = lazy(() => import('./pages/admin/Bills.jsx'));
const Execom = lazy(() => import('./pages/admin/Execom.jsx'));
const SendMail = lazy(() => import('./pages/admin/SendMail.jsx'));
const StudentHome = lazy(() => import('./pages/student/Home.jsx'));
const Profile = lazy(() => import('./pages/student/Profile.jsx'));
const Drives = lazy(() => import('./pages/shared/Drives.jsx'));
const Forum = lazy(() => import('./pages/shared/Forum.jsx'));
const Alumni = lazy(() => import('./pages/shared/Alumni.jsx'));

const homeFor = (role) => (role === 'student' ? '/home' : '/dashboard');

/** Guards a group of routes by role; sends first-time users to change their password. */
function RequireRole({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner className="min-h-screen" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner className="min-h-screen" />;

  const staff = ['admin', 'execom'];
  return (
    <Suspense fallback={<Spinner className="min-h-screen" />}>
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homeFor(user.role)} replace /> : <Login />} />
      <Route path="/change-password" element={user ? <ChangePassword /> : <Navigate to="/login" replace />} />

      <Route element={<RequireRole><Layout /></RequireRole>}>
        <Route index element={<Navigate to={user ? homeFor(user.role) : '/login'} replace />} />
        <Route path="/dashboard" element={<RequireRole roles={staff}><Dashboard /></RequireRole>} />
        <Route path="/students" element={<RequireRole roles={staff}><Students /></RequireRole>} />
        <Route path="/placements" element={<RequireRole roles={staff}><Placements /></RequireRole>} />
        <Route path="/bills" element={<RequireRole roles={staff}><Bills /></RequireRole>} />
        <Route path="/mail" element={<RequireRole roles={staff}><SendMail /></RequireRole>} />
        <Route path="/execom" element={<RequireRole roles={['admin']}><Execom /></RequireRole>} />
        <Route path="/home" element={<RequireRole roles={['student']}><StudentHome /></RequireRole>} />
        <Route path="/profile" element={<RequireRole roles={['student']}><Profile /></RequireRole>} />
        <Route path="/drives" element={<Drives />} />
        <Route path="/forum" element={<Forum />} />
        <Route path="/alumni" element={<Alumni />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}
