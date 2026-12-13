import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, MessageSquare, Megaphone, Calendar, HandHeart, Star, LogOut, Menu, X,
  Sun, Moon, BookOpen, Heart, Library, Mail, ChevronLeft, ChevronRight, HeartHandshake, LayoutGrid,
  Building2, Trash2, Newspaper, ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/useAuthContext';
import { AdminThemeProvider } from '../context/AdminThemeContext';
import { useAdminTheme } from '../context/adminTheme';
import ResponsiveImage from './ResponsiveImage';
import { responsive } from '../utils/responsiveImage';
import { cn } from './ui/cn';

type Item = { icon: ReactNode; label: string; route: string };
const I = { size: 18, 'aria-hidden': true } as const;

const NAV: { heading: string; items: Item[] }[] = [
  { heading: 'Overview', items: [{ icon: <LayoutDashboard {...I} />, label: 'Analytics', route: '/admin' }] },
  {
    heading: 'People',
    items: [
      { icon: <Users {...I} />, label: 'Users', route: '/admin/users' },
      { icon: <MessageSquare {...I} />, label: 'Messages', route: '/admin/contacts' },
      { icon: <HandHeart {...I} />, label: 'Prayer requests', route: '/admin/prayer-requests' },
      { icon: <HeartHandshake {...I} />, label: 'Counselling', route: '/admin/counselling' },
      { icon: <Star {...I} />, label: 'Testimonies', route: '/admin/testimonies' },
    ],
  },
  {
    heading: 'Content',
    items: [
      { icon: <LayoutGrid {...I} />, label: 'Home hero', route: '/admin/hero-slides' },
      { icon: <Calendar {...I} />, label: 'Events', route: '/admin/events' },
      { icon: <BookOpen {...I} />, label: 'Sermons', route: '/admin/sermons' },
      { icon: <Newspaper {...I} />, label: 'Blog', route: '/admin/blog' },
      { icon: <Megaphone {...I} />, label: 'Announcements', route: '/admin/announcements' },
      { icon: <Library {...I} />, label: 'Books', route: '/admin/books' },
      { icon: <Building2 {...I} />, label: 'Ministries', route: '/admin/ministries' },
    ],
  },
  {
    heading: 'Giving and email',
    items: [
      { icon: <Heart {...I} />, label: 'Donations', route: '/admin/donations' },
      { icon: <Mail {...I} />, label: 'Bulk email', route: '/admin/bulk-email' },
    ],
  },
  { heading: 'Housekeeping', items: [{ icon: <Trash2 {...I} />, label: 'Recently deleted', route: '/admin/trash' }] },
];

function Brand({ collapsed, dark }: { collapsed?: boolean; dark: boolean }) {
  return (
    <Link to="/admin" className="flex min-w-0 items-center gap-2.5 rounded-md">
      <ResponsiveImage image={responsive('Logoo.png')} alt="" className="h-8 w-auto shrink-0" sizes="36px" />
      <span className={cn('leading-tight', collapsed && 'lg:sr-only')}>
        <span className={cn('block text-[0.9375rem] font-bold', dark ? 'text-on-night' : 'text-ink')}>Global Flame</span>
        <span className={cn('block text-xs font-semibold uppercase tracking-[0.12em]', dark ? 'text-on-night/70' : 'text-muted')}>Admin</span>
      </span>
    </Link>
  );
}

const AdminLayoutInner = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  const { logout } = useAuth();
  const { isDark, toggleTheme } = useAdminTheme();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Close the phone drawer on navigation and on Escape.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const shell = isDark ? 'bg-night text-on-night' : 'bg-canvas text-ink';
  const panel = isDark ? 'bg-night-2 border-night-line' : 'bg-surface border-line';
  const quiet = isDark ? 'text-on-night/75 hover:bg-white/5 hover:text-on-night' : 'text-body hover:bg-subtle hover:text-ink';
  const current = isDark ? 'bg-white/10 text-on-night' : 'bg-plum-tint text-plum';
  const iconBtn = cn('inline-flex size-10 items-center justify-center rounded-md transition-colors', quiet);
  const themeLabel = isDark ? 'Use light theme' : 'Use dark theme';

  return (
    <div className={cn('flex h-screen overflow-hidden', shell)}>
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>

      {!!open && <div className="fixed inset-0 z-30 bg-night/60 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}

      <aside
        aria-label="Admin"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r transition-[transform,width] duration-200 lg:static lg:translate-x-0',
          panel,
          collapsed ? 'w-64 lg:w-[72px]' : 'w-64',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className={cn('flex h-16 items-center gap-2 border-b px-4', isDark ? 'border-night-line' : 'border-line')}>
          <div className="min-w-0 flex-1"><Brand collapsed={collapsed} dark={isDark} /></div>
          <button type="button" onClick={() => setOpen(false)} className={cn(iconBtn, 'lg:hidden')} aria-label="Close menu">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Admin sections" className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          {NAV.map((group) => (
            <div key={group.heading} className="mb-5 last:mb-0">
              <p className={cn('mb-1.5 px-3 text-xs font-semibold uppercase tracking-[0.1em]', isDark ? 'text-on-night/55' : 'text-muted', collapsed && 'lg:sr-only')}>
                {group.heading}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.route}>
                    <NavLink
                      to={item.route}
                      end={item.route === '/admin'}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) => cn('flex items-center gap-3 rounded-md px-3 py-2.5 text-[0.9375rem] font-medium transition-colors', isActive ? current : quiet)}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span className={cn('truncate', collapsed && 'lg:sr-only')}>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className={cn('space-y-0.5 border-t p-3', isDark ? 'border-night-line' : 'border-line')}>
          <a href="/" target="_blank" rel="noopener noreferrer" className={cn('flex items-center gap-3 rounded-md px-3 py-2.5 text-[0.9375rem] font-medium', quiet)}>
            <ExternalLink size={18} aria-hidden="true" className="shrink-0" />
            <span className={cn(collapsed && 'lg:sr-only')}>View website<span className="sr-only"> (opens in a new tab)</span></span>
          </a>
          <button type="button" onClick={toggleTheme} className={cn('hidden w-full items-center gap-3 rounded-md px-3 py-2.5 text-[0.9375rem] font-medium lg:flex', quiet)}>
            {isDark ? <Sun size={18} aria-hidden="true" className="shrink-0" /> : <Moon size={18} aria-hidden="true" className="shrink-0" />}
            <span className={cn(collapsed && 'lg:sr-only')}>{themeLabel}</span>
          </button>
          <button type="button" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed} className={cn('hidden w-full items-center gap-3 rounded-md px-3 py-2.5 text-[0.9375rem] font-medium lg:flex', quiet)}>
            {collapsed ? <ChevronRight size={18} aria-hidden="true" className="shrink-0" /> : <ChevronLeft size={18} aria-hidden="true" className="shrink-0" />}
            <span className={cn(collapsed && 'lg:sr-only')}>{collapsed ? 'Expand menu' : 'Collapse menu'}</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className={cn('flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-[0.9375rem] font-medium transition-colors', isDark ? 'text-on-night/75 hover:bg-white/5' : 'text-danger hover:bg-danger-tint')}
          >
            <LogOut size={18} aria-hidden="true" className="shrink-0" />
            <span className={cn(collapsed && 'lg:sr-only')}>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className={cn('flex h-14 items-center justify-between border-b px-4 lg:hidden', panel)}>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpen(true)} className={iconBtn} aria-label="Open menu" aria-expanded={open}>
              <Menu size={20} aria-hidden="true" />
            </button>
            <Brand dark={isDark} />
          </div>
          <button type="button" onClick={toggleTheme} className={iconBtn} aria-label={themeLabel}>
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
        </header>
        <main id="admin-main" tabIndex={-1} className="flex-1 overflow-y-auto outline-none">
          <div className="min-h-full px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
};

const AdminLayout = ({ children }: { children: ReactNode }) => (
  <AdminThemeProvider>
    <AdminLayoutInner>{children}</AdminLayoutInner>
  </AdminThemeProvider>
);

export default AdminLayout;
