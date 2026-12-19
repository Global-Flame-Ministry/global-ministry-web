import type { ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import ResponsiveImage from '../ResponsiveImage';
import { responsive } from '../../utils/responsiveImage';

type Props = { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean };

/** The sign-in, register and password pages: logo, one card, a way back. Never indexed. */
export default function AuthShell({ title, description, children, footer, wide }: Props) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Helmet>
        <title>{`${title} · Global Flame Ministry`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <header className="px-5 py-5 sm:px-8">
        <Link to="/" className="inline-flex items-center gap-2.5 rounded-md">
          <ResponsiveImage image={responsive('Logoo.png')} alt="" className="h-9 w-auto" sizes="40px" />
          <span className="leading-tight">
            <span className="block text-[0.9375rem] font-bold tracking-[-0.01em] text-ink">Global Flame</span>
            <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted">Ministry</span>
          </span>
        </Link>
      </header>
      <main id="main" tabIndex={-1} className="flex flex-1 items-start justify-center px-5 pb-16 pt-4 outline-none sm:items-center sm:px-8">
        <div className={wide ? 'w-full max-w-xl' : 'w-full max-w-md'}>
          <div className="-mx-5 border-y border-line bg-surface px-5 py-6 sm:mx-0 sm:rounded-lg sm:border sm:p-8">
            <h1 className="text-2xl sm:text-[1.75rem]">{title}</h1>
            {!!description && <p className="mt-2 text-body">{description}</p>}
            <div className="mt-7">{children}</div>
          </div>
          {!!footer && <div className="mt-6 text-center text-[0.9375rem] text-body">{footer}</div>}
          <p className="mt-6 text-center text-sm">
            <Link to="/" className="text-muted hover:text-ink hover:underline hover:underline-offset-4">Back to the website</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

/** A notice inside an auth card: info (plum tint), warning or success. */
export function AuthNotice({ tone = 'info', children }: { tone?: 'info' | 'warning' | 'success' | 'danger'; children: ReactNode }) {
  const cls = {
    info: 'border-line bg-plum-tint text-ink',
    warning: 'border-warning/30 bg-warning-tint text-ink',
    success: 'border-success/30 bg-success-tint text-ink',
    danger: 'border-danger/30 bg-danger-tint text-danger',
  }[tone];
  return <div role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'} className={`mb-6 rounded-md border px-4 py-3 text-[0.9375rem] ${cls}`}>{children}</div>;
}
