import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  UtensilsCrossed,
  MessageSquare,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Flame
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin/overview', icon: LayoutDashboard },
  { label: 'Reservations', to: '/admin/reservations', icon: CalendarCheck },
  { label: 'Menu Items', to: '/admin/menu', icon: UtensilsCrossed },
  { label: 'Enquiries', to: '/admin/enquiries', icon: MessageSquare },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
  { label: 'Notification Logs', to: '/admin/notifications', icon: Bell }
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-charcoal-950 p-5">
      <div>
        <div className="flex items-center gap-2.5 border-b border-charcoal-800 pb-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-saffron-500/20 text-saffron-400">
            <Flame className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-semibold text-stonecream-100">
              SAFFRON &amp; STONE
            </p>
            <p className="text-[11px] text-gold-300">Admin Control Center</p>
          </div>
        </div>

        <nav className="mt-6 space-y-1.5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-saffron-500/15 text-saffron-400 border border-saffron-500/30'
                      : 'text-stonecream-300 hover:bg-charcoal-850 hover:text-stonecream-100'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-charcoal-800 pt-4">
        <div className="px-2">
          <p className="text-xs font-semibold text-stonecream-100">{admin?.name}</p>
          <p className="text-[11px] text-stonecream-400">
            {admin?.email} &bull; {admin?.role}
          </p>
        </div>

        <Link
          to="/"
          className="flex items-center gap-2 rounded-xl border border-charcoal-800 px-3 py-2 text-xs text-stonecream-300 hover:border-gold-400/30 hover:text-stonecream-100"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View Public Website
        </Link>

        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-950/25 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/50"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-charcoal-900 text-stonecream-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-charcoal-800 lg:block">
        {navContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-charcoal-800">{navContent}</div>
          <div
            className="flex-1 bg-black/70"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-charcoal-800 bg-charcoal-950 px-4 py-3.5 lg:hidden">
          <span className="font-display text-xl font-semibold text-stonecream-100">
            SAFFRON &amp; STONE Admin
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            className="rounded-lg border border-charcoal-700 p-2 text-stonecream-200"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
