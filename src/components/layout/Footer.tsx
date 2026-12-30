import { Link } from 'react-router-dom';
import { CHURCH } from '../../seo/site';
import { serviceTimes } from '../../utils/serviceTimes';
import { Container } from '../ui/Layout';
import { FacebookIcon, InstagramIcon, YouTubeIcon } from '../ui/BrandIcons';
import { NewsletterSignup } from '../newsletter/NewsletterSignup';

const EXPLORE = [
  { label: 'About us', to: '/about' },
  { label: 'Sermons', to: '/sermons' },
  { label: 'Events', to: '/events' },
  { label: 'Ministries', to: '/ministries' },
  { label: 'Prayer request', to: '/prayer-request' },
  { label: 'Counselling', to: '/counselling' },
  { label: 'Give', to: '/give' },
];

const SOCIAL = [
  { label: 'Facebook', href: CHURCH.social[0], Icon: FacebookIcon },
  { label: 'Instagram', href: CHURCH.social[1], Icon: InstagramIcon },
  { label: 'YouTube', href: CHURCH.social[2], Icon: YouTubeIcon },
];

/** "+2348138163685" → "+234 813 816 3685". */
const prettyPhone = (p: string) => p.replace(/^\+234(\d{3})(\d{3})(\d{4})$/, '+234 $1 $2 $3');

const heading = 'mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-gold';
const link = 'text-on-night/90 underline-offset-4 hover:text-white hover:underline';

export default function Footer() {
  return (
    <footer className="on-night bg-night text-on-night-muted">
      <NewsletterSignup
        layout="strip"
        source="footer"
        heading="Get new posts and announcements by email"
        text="New blog posts and church announcements from Global Flame Ministry. Confirm once, unsubscribe any time."
      />
      <Container className="py-14 lg:py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            {/* Ministry colours: flame gold with a plum glow; a light sweeps across it now and then (index.css). */}
            <p className="brand-shine text-2xl font-bold tracking-[-0.02em]">Global Flame Ministry</p>
            <p className="mt-3 max-w-sm text-[0.9375rem]">
              Raising a people of power who will manifest the Kingdom and the realities of the fullness of Christ through the Spirit.
            </p>
            <ul className="mt-6 flex gap-2">
              {SOCIAL.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${label} (opens in a new tab)`}
                    className="inline-flex size-11 items-center justify-center rounded-md border border-night-line text-on-night hover:border-on-night-muted"
                  >
                    <Icon />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className={heading}>Services</h2>
            <ul className="space-y-2.5 text-[0.9375rem] text-on-night/90 tnum">
              {serviceTimes().map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>

          <nav aria-label="Footer" className="lg:col-span-2">
            <h2 className={heading}>Explore</h2>
            <ul className="space-y-2.5 text-[0.9375rem]">
              {EXPLORE.map((l) => (
                <li key={l.to}><Link to={l.to} className={link}>{l.label}</Link></li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className={heading}>Find us</h2>
            <address className="space-y-2.5 text-[0.9375rem] not-italic">
              <p className="text-on-night/90">
                {CHURCH.streetAddress.replace('Off', 'off')}, {CHURCH.locality}, {CHURCH.region}
              </p>
              <p><a href={`tel:${CHURCH.phone}`} className={link}>{prettyPhone(CHURCH.phone)}</a></p>
              <p><a href={`mailto:${CHURCH.email}`} className={link}>{CHURCH.email}</a></p>
            </address>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-night-line pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Global Flame Ministry. Registered with the CAC.</p>
          <p>
            <Link to="/contact" className={link}>Contact us</Link>
          </p>
        </div>
      </Container>
    </footer>
  );
}
