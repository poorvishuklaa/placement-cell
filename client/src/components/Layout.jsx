import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import {
  LayoutDashboard, Users, Briefcase, Award, MessagesSquare, Receipt, GraduationCap, UserCog, Mail, UserRound, LogOut, Menu, X, KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const NAV = {
  admin: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/students', label: 'Students', icon: Users },
    { to: '/drives', label: 'Drives', icon: Briefcase },
    { to: '/placements', label: 'Placements', icon: Award },
    { to: '/forum', label: 'Forum', icon: MessagesSquare },
    { to: '/bills', label: 'Bills', icon: Receipt },
    { to: '/alumni', label: 'Alumni', icon: GraduationCap },
    { to: '/execom', label: 'Execom', icon: UserCog },
    { to: '/mail', label: 'Send email', icon: Mail },
  ],
  execom: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/students', label: 'Students', icon: Users },
    { to: '/drives', label: 'Drives', icon: Briefcase },
    { to: '/placements', label: 'Placements', icon: Award },
    { to: '/forum', label: 'Forum', icon: MessagesSquare },
    { to: '/bills', label: 'Bills', icon: Receipt },
    { to: '/alumni', label: 'Alumni', icon: GraduationCap },
    { to: '/mail', label: 'Send email', icon: Mail },
  ],
  student: [
    { to: '/home', label: 'Home', icon: LayoutDashboard },
    { to: '/drives', label: 'Drives', icon: Briefcase },
    { to: '/profile', label: 'My profile', icon: UserRound },
    { to: '/forum', label: 'Forum', icon: MessagesSquare },
    { to: '/alumni', label: 'Alumni', icon: GraduationCap },
  ],
};

const ROLE_LABEL = { admin: 'Placement Officer', execom: 'Execom', student: 'Student' };

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <img src="/favicon.svg" alt="" className="size-8" />
        <div>
          <p className="text-sm font-semibold text-white">Smart Placement Cell</p>
          <p className="text-xs text-slate-400">{ROLE_LABEL[user.role]} portal</p>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 px-3">
        {NAV[user.role].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <Icon className="size-4.5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="mb-2 px-3">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs text-slate-400">{user.registerNumber ?? user.designation ?? user.email}</p>
        </div>
        <NavLink to="/change-password" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
          <KeyRound className="size-4.5" /> Change password
        </NavLink>
        <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
          <LogOut className="size-4.5" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-slate-900 lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-slate-900">
            <button className="absolute right-3 top-5 text-slate-400" onClick={() => setOpen(false)} aria-label="Close menu">
              <X className="size-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-6 text-slate-700" />
          </button>
          <span className="font-semibold">Smart Placement Cell</span>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
