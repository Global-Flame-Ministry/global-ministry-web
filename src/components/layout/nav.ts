export type NavItem = { label: string; to: string; desc?: string };
export type NavGroup = { label: string; items: NavItem[]; match: string[] };
export type Entry = NavItem | NavGroup;

/** Main navigation. Exported for tests and for the footer's "Explore" list. */
export const NAV: Entry[] = [
  { label: 'Home', to: '/' },
  {
    label: 'About',
    match: ['/about', '/our-story', '/our-mission', '/senior-pastor', '/co-pastor', '/core-beliefs'],
    items: [
      { label: 'About us', to: '/about' },
      { label: 'Our story', to: '/our-story' },
      { label: 'Our mission', to: '/our-mission' },
      { label: 'Senior pastor', to: '/senior-pastor', desc: 'Apostle Danjuma Musa' },
      { label: 'Co-pastor', to: '/co-pastor', desc: 'Pastor Faith Danjuma' },
      { label: 'What we believe', to: '/core-beliefs' },
    ],
  },
  { label: 'Sermons', to: '/sermons' },
  { label: 'Events', to: '/events' },
  { label: 'Ministries', to: '/ministries' },
  {
    label: 'Blog & media',
    match: ['/blog', '/clips', '/books', '/announcements'],
    items: [
      { label: 'Blog', to: '/blog' },
      { label: 'Short clips', to: '/clips' },
      { label: 'Books', to: '/books' },
      { label: 'Announcements', to: '/announcements' },
    ],
  },
  { label: 'Plan a visit', to: '/plan-your-visit' },
];

export const isGroup = (e: Entry): e is NavGroup => 'items' in e;
