/**
 * Real copy for the redesigned pages, taken from the ministry's existing pages (Our Story,
 * Plan Your Visit, Core Beliefs) and the facts Simon confirmed on 2026-12-13.
 * Anything not confirmed is a visible [placeholder], never invented.
 */

export const TAGLINE = 'Raising a people of power.';
export const MANDATE =
  'Who will manifest the Kingdom and the realities of the fullness of Christ through the Spirit.';

export const LEADERS = {
  senior: { name: 'Apostle Danjuma Musa', role: 'Senior Pastor' },
  co: { name: 'Pastor Faith Danjuma', role: 'Co-Pastor' },
} as const;

/** One line per service, from the Plan Your Visit page. Keyed by the name in CHURCH.services. */
export const SERVICE_NOTES: Record<string, string> = {
  'Power Service': 'Worship, the Word and the tangible presence of God.',
  'Morning Glory': 'Start your Saturday with worship, intercession and the fire of the Holy Spirit.',
  'Discipleship Class': 'Straight after Morning Glory: structured teaching for growth in the Word.',
  'Counselling Session': 'One-on-one and group sessions with our pastoral team. Come as you are.',
};

export const STORY =
  'Global Flame Ministry began on 25 December 1999 and was registered with the Corporate Affairs Commission in 2007. ' +
  'Under the leadership of Apostle Danjuma Musa and Pastor Faith Danjuma, it has one mandate: to ignite the passion ' +
  'of Christ in the hearts of men and women worldwide.';

/** First four of the nine convictions on /core-beliefs, shortened to one line each. */
export const BELIEFS = [
  { title: 'The Holy Scripture', body: 'The Bible is the inspired, infallible and authoritative Word of God.' },
  { title: 'The Trinity', body: 'One God, eternally existent in three persons: Father, Son and Holy Spirit.' },
  { title: 'Jesus Christ', body: 'His virgin birth, sinless life, atoning death, bodily resurrection and ascension.' },
  { title: 'Salvation by grace', body: 'By grace alone, through faith alone, in Christ alone.' },
];

/** Ways to take part, shown as four cards on Home. */
export const NEXT_STEPS = [
  { title: 'Request prayer', body: 'Share what’s on your heart. Our prayer team stands with you.', to: '/prayer-request' },
  { title: 'Book counselling', body: 'Confidential time with our pastoral team.', to: '/counselling' },
  { title: 'Share a testimony', body: 'Tell us what God has done. Your story builds someone’s faith.', to: '/youth/reviews' },
  { title: 'Give', body: 'Tithes, offerings and seeds. No account needed.', to: '/give' },
];

export const CATEGORY_LABEL = {
  Conference: 'Conference',
  PowerService: 'Power Service',
  MorningGlory: 'Morning Glory',
} as const;
