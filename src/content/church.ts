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
  'Led by the Holy Spirit through Apostle Danjuma Musa and Pastor Faith Danjuma, it carries one mandate from God: to ignite ' +
  'the passion of Christ in the hearts of men and women worldwide.';

/** First four of the nine convictions on /core-beliefs, shortened to one line each. */
export const BELIEFS = [
  { title: 'The Holy Scripture', body: 'The Bible is the inspired, infallible and authoritative Word of God.' },
  { title: 'The Trinity', body: 'One God, eternally existent in three persons: Father, Son and Holy Spirit.' },
  { title: 'Jesus Christ', body: 'His virgin birth, sinless life, atoning death, bodily resurrection and ascension.' },
  { title: 'Salvation by grace', body: 'By grace alone, through faith alone, in Christ alone.' },
];

/** Ways to take part, shown as four cards on Home, each in the colour of what it is for. */
export const NEXT_STEPS = [
  { title: 'Request prayer', body: 'Share what’s on your heart. Our prayer team stands with you before God.', to: '/prayer-request', tone: 'prayer' },
  { title: 'Book counselling', body: 'Confidential, prayerful time with our pastoral team.', to: '/counselling', tone: 'care' },
  { title: 'Give', body: 'Tithes, offerings and seeds. No account needed.', to: '/give', tone: 'give' },
  { title: 'Share a testimony', body: 'Tell us what God has done. Your story builds someone’s faith.', to: '/youth/reviews', tone: 'praise' },
] as const;

export const CATEGORY_LABEL = {
  Conference: 'Conference',
  PowerService: 'Power Service',
  MorningGlory: 'Morning Glory',
} as const;

/** Milestones from the ministry's About page (typo "Recieved" corrected). */
export const MILESTONES = [
  { year: '1999', title: 'The divine mandate', body: 'A call to ignite global transformation, and the slogan “Raising a people who will manifest the Kingdom”.' },
  { year: '2007', title: 'Registered and reaching out', body: 'Formal registration with the Corporate Affairs Commission (CAC/IT/NO 263303) and the first international outreach.' },
  { year: 'Today', title: 'The flame continues', body: 'By the grace of God, impacting thousands across states, nations and continents.' },
];

export const MISSION =
  'We envision a people who will be filled with the power of the Holy Ghost, impact lives and make heaven. We also spread the ' +
  'love of Christ across nations, raising transformed lives through the Word of God, worship, discipleship and compassionate ' +
  'outreach. We are committed to building a community where faith grows, hope is restored and purpose is discovered.';

export const VISION =
  'To be clothed in the power of the Holy Spirit and to take the gospel to the nations of the world. To see lives empowered ' +
  'spiritually, families restored and communities transformed through the power of God’s presence. We envision a global ' +
  'movement of believers walking in purpose, love and unwavering faith.';

/** The nine convictions, word for word from /core-beliefs (dashes and capitals tidied). */
export const ALL_BELIEFS = [
  { title: 'The Holy Scripture', body: 'We believe the Bible is the inspired, infallible and authoritative Word of God. It is the supreme standard by which all human conduct, creeds and opinions shall be tried.' },
  { title: 'Discipleship', body: 'We believe every believer is called to grow into the likeness of Christ through intentional discipleship: studying the Word, sitting under sound teaching, serving others and reproducing their faith in the lives of those around them. Disciples make disciples.' },
  { title: 'The Trinity', body: 'We believe in one God, eternally existent in three persons: Father, Son and Holy Spirit. Each person is fully God, yet there is one God.' },
  { title: 'The person of Jesus Christ', body: 'We believe in the deity of our Lord Jesus Christ, in His virgin birth, in His sinless life, in His miracles, in His atoning death, in His bodily resurrection, in His ascension to the right hand of the Father, and in His personal return in power and glory.' },
  { title: 'Salvation by grace', body: 'We believe that for the salvation of lost and sinful people, regeneration by the Holy Spirit is absolutely essential. Salvation is by grace alone, through faith alone, in Christ alone.' },
  { title: 'The Holy Spirit', body: 'We believe in the present ministry of the Holy Spirit, by whose indwelling the Christian is enabled to live a godly life and exercise gifts for the building up of the body of Christ.' },
  { title: 'The resurrection', body: 'We believe in the resurrection of both the saved and the lost: they that are saved unto the resurrection of life, and they that are lost unto the resurrection of damnation.' },
  { title: 'The spiritual unity of believers', body: 'We believe in the spiritual unity of believers in our Lord Jesus Christ. All who are born again are members of the body of Christ, regardless of denominational affiliation.' },
  { title: 'Prayer', body: 'We believe in the power of prayer and its central role in the life of every believer and the corporate life of the church. Prayer is both a privilege and a responsibility.' },
];

/** The About pages, in reading order (PageNav uses this). */
export const ABOUT_SERIES = [
  { to: '/about', label: 'About us' },
  { to: '/our-story', label: 'Our story' },
  { to: '/our-mission', label: 'Our mission' },
  { to: '/senior-pastor', label: 'Senior pastor' },
  { to: '/co-pastor', label: 'Co-pastor' },
  { to: '/core-beliefs', label: 'What we believe' },
];

export const aboutNeighbours = (path: string) => {
  const i = ABOUT_SERIES.findIndex((p) => p.to === path);
  return { prev: ABOUT_SERIES[i - 1], next: ABOUT_SERIES[i + 1] };
};
