import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bot,
  Building2,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Radar,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const navItems = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/projects', label: 'Projects', icon: FolderKanban },
  { to: '/app/change-requests', label: 'Change Requests', icon: ClipboardList },
  { to: '/app/ai-assistant', label: 'AI Assistant', icon: Bot, badge: 'OpenRouter' },
];

export const AppLayout: React.FC = () => {
  const { user, isDemoMode, signOut, resetDemoToEmpty, resetDemoWithSampleData, projects } =
    useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#0B192C] text-slate-200 shrink-0">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <Radar className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-white text-sm leading-tight">ChangeOrder Radar</div>
              <div className="text-[11px] text-slate-400">Scope &amp; Cost Control</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/30 text-blue-300 border border-blue-400/30">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {isDemoMode && (
          <div className="mx-3 mb-4 p-3 rounded-xl bg-white/5 border border-white/10 text-xs">
            <div className="flex items-center gap-1.5 text-amber-300 font-semibold mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Demo Mode Active
            </div>
            <p className="text-slate-400 leading-relaxed mb-2.5">
              Changes persist in your browser. Connect Supabase in <code>.env</code> for cloud sync.
            </p>
            <div className="flex gap-1.5">
              {projects.length > 0 ? (
                <button
                  type="button"
                  onClick={resetDemoToEmpty}
                  className="flex-1 py-1.5 px-2 rounded bg-white/10 hover:bg-white/15 text-slate-200 text-[11px] font-medium transition"
                >
                  Empty State
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetDemoWithSampleData}
                  className="flex-1 py-1.5 px-2 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-medium transition flex items-center justify-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Load Sample
                </button>
              )}
            </div>
          </div>
        )}

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-blue-600/20 border border-blue-400/30 flex items-center justify-center text-blue-300 font-semibold text-sm">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'C'}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-white truncate">{user?.fullName}</div>
              <div className="text-xs text-slate-400 truncate flex items-center gap-1">
                <Building2 className="w-3 h-3 shrink-0" />
                {user?.companyName}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between sticky top-0 z-30">
          <Link to="/app/dashboard" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#0B192C] flex items-center justify-center text-white">
              <Radar className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm">ChangeOrder Radar</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#0B192C] text-white px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-blue-600 text-white' : 'text-slate-300'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-300 hover:bg-white/5"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
