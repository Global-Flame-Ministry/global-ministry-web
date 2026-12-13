import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, matchPath, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/useAuthContext';
import { queryClient } from '../../queryClient';
import { routeQueryMap } from '../../utils/routeQueryMap';
import { responsive } from '../../utils/responsiveImage';
import ResponsiveImage from '../ResponsiveImage';
import { cn } from '../ui/cn';
import { LinkButton } from '../ui/Button';
import { NAV, isGroup, type NavGroup } from './nav';


/** Warm the next page's data on hover/focus/touch, without delaying the click. */
function prefetch(path: string) {
  for (const entry of routeQueryMap) {
    const m = matchPath(entry.pattern, path);
    if (!m) continue;
    for (const q of entry.getQueries(m.params as Record<string, string | undefined>)) {
      void queryClient.prefetchQuery({ queryKey: q.queryKey, queryFn: q.queryFn, staleTime: 60_000 });
    }
    return;
  }
}
const intent = (to: string) => ({ onMouseEnter: () => prefetch(to), onFocus: () => prefetch(to), onTouchStart: () => prefetch(to) });

export function Logo({ onNight = false }: { onNight?: boolean }) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5 rounded-md" aria-label="Global Flame Ministry, home">
      <ResponsiveImage image={responsive('Logoo.png')} alt="" sizes="28px" priority className="h-9 w-auto" />
      <span className="flex flex-col leading-none">
        <span className={cn('text-[1.0625rem] font-bold tracking-[-0.02em]', onNight ? 'text-on-night' : 'text-ink')}>Global Flame</span>
        <span className={cn('mt-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em]', onNight ? 'text-on-night-muted' : 'text-muted')}>
          Ministry
        </span>
      </span>
    </Link>
  );
}

const linkBase = 'relative inline-flex min-h-11 items-center rounded-md px-3 text-[0.9375rem] font-medium transition-colors';
const activeBar = "after:absolute after:inset-x-3 after:-bottom-[calc((var(--nav-h)-2.75rem)/2)] after:h-0.5 after:bg-plum after:content-['']";

function Dropdown({ group, active }: { group: NavGroup; active: boolean }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div
      ref={wrap}
      className="relative"
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => { if (!wrap.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
    >
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        className={cn(linkBase, 'gap-1', active ? cn('text-plum', activeBar) : 'text-body hover:text-ink')}
      >
        {group.label}
        <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <div id={id} hidden={!open} className="absolute left-0 top-full z-50 pt-2">
        <ul className="w-64 rounded-lg border border-line bg-surface p-1.5 shadow-overlay">
          {group.items.map((it) => (
            <li key={it.to}>
              <NavLink
                to={it.to}
                {...intent(it.to)}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn('flex flex-col rounded-md px-3 py-2.5 hover:bg-subtle', isActive ? 'text-plum' : 'text-ink')
                }
              >
                <span className="text-[0.9375rem] font-medium">{it.label}</span>
                {!!it.desc && <span className="text-sm text-muted">{it.desc}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function AccountLinks({ onNavigate, layout }: { onNavigate?: () => void; layout: 'bar' | 'drawer' }) {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const cls =
    layout === 'bar'
      ? cn(linkBase, 'text-body hover:text-ink')
      : 'flex min-h-12 items-center rounded-md px-3 text-base font-medium text-ink hover:bg-subtle';
  if (!isAuthenticated) {
    return (
      <Link to="/login" className={cls} onClick={onNavigate}>
        Log in
      </Link>
    );
  }
  return (
    <>
      {!!isAdmin && (
        <Link to="/admin" className={cls} onClick={onNavigate}>
          Admin
        </Link>
      )}
      <Link to="/dashboard" className={cls} onClick={onNavigate}>
        My account
      </Link>
      <button type="button" className={cn(cls, 'text-left')} onClick={() => { logout(); onNavigate?.(); }}>
        Log out
      </button>
    </>
  );
}

function Drawer({ open, onClose, id }: { open: boolean; onClose: () => void; id: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLElement>('button, a')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;
  const row = (active: boolean) =>
    cn('flex min-h-12 items-center rounded-md px-3 text-base font-medium', active ? 'bg-subtle text-plum' : 'text-ink hover:bg-subtle');

  return (
    <div className="fixed inset-0 z-[90] lg:hidden">
      <div className="absolute inset-0 bg-night/50" aria-hidden="true" onClick={onClose} />
      <div
        ref={panel}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col bg-surface shadow-overlay"
      >
        <div className="flex h-[var(--nav-h)] items-center justify-between border-b border-line px-5">
          <span className="text-sm font-semibold text-muted">Menu</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-subtle"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-0.5">
            {NAV.map((e) =>
              isGroup(e) ? (
                <li key={e.label} className="pt-3">
                  <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted">{e.label}</p>
                  <ul>
                    {e.items.map((it) => (
                      <li key={it.to}>
                        <Link to={it.to} {...intent(it.to)} onClick={onClose} className={row(pathname === it.to)} aria-current={pathname === it.to ? 'page' : undefined}>
                          {it.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ) : (
                <li key={e.to}>
                  <Link to={e.to} {...intent(e.to)} onClick={onClose} className={row(pathname === e.to)} aria-current={pathname === e.to ? 'page' : undefined}>
                    {e.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
          <div className="mt-4 border-t border-line pt-4">
            <AccountLinks layout="drawer" onNavigate={onClose} />
          </div>
        </nav>
        <div className="border-t border-line p-4">
          <LinkButton to="/give" block size="lg" onClick={onClose}>
            Give
          </LinkButton>
        </div>
      </div>
    </div>
  );
}

export default function Navbar({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const drawerId = useId();
  const menuBtn = useRef<HTMLButtonElement>(null);

  // Close the drawer whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(false); }

  const close = () => { setOpen(false); menuBtn.current?.focus(); };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-plum focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-[var(--nav-h)] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-0.5">
            {NAV.map((e) =>
              isGroup(e) ? (
                <li key={e.label}>
                  <Dropdown group={e} active={e.match.some((p) => pathname === p || pathname.startsWith(`${p}/`))} />
                </li>
              ) : (
                <li key={e.to}>
                  <NavLink
                    to={e.to}
                    end={e.to === '/'}
                    {...intent(e.to)}
                    className={({ isActive }) => cn(linkBase, isActive ? cn('text-plum', activeBar) : 'text-body hover:text-ink')}
                  >
                    {e.label}
                  </NavLink>
                </li>
              ),
            )}
          </ul>
        </nav>
        <div className="flex items-center gap-1.5">
          <div className="hidden items-center lg:flex">
            <AccountLinks layout="bar" />
          </div>
          <LinkButton to="/give" size="sm" className="ml-1.5 px-4">
            Give
          </LinkButton>
          <button
            ref={menuBtn}
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls={drawerId}
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-subtle lg:hidden"
          >
            <Menu className="size-6" aria-hidden="true" />
          </button>
        </div>
      </div>
      {children}
      <Drawer open={open} onClose={close} id={drawerId} />
    </header>
  );
}
