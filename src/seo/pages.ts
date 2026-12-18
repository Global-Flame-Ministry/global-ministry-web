/**
 * SEO-005: titles and descriptions of the public pages with fixed content, keyed by path.
 * <SEO page="/about" /> reads from here, and the build writes the same tags into each page's HTML
 * (vite.config.ts), so search engines and link previews see them without running JavaScript.
 */
export interface StaticPageSeo {
  title: string;
  description: string;
  image?: string;
}

export const STATIC_PAGES: Record<string, StaticPageSeo> = {
  '/about': { title: 'About Global Flame Ministry', description: 'Learn about Global Flame Ministry, our story, leadership, and core beliefs.' },
  '/announcements': { title: 'Announcements', description: 'Latest announcements and updates from Global Flame Ministry.' },
  '/blog': { title: 'Blog — Stories & Insights', description: 'Inspiring stories, spiritual insights, and community updates from Global Flame Ministry.' },
  '/books': { title: 'Books & Resources', description: 'Kingdom literature and recommended books from Global Flame Book Store.' },
  '/clips': { title: 'Short Clips', description: 'Watch short video clips from Global Flame Ministry — moments of worship, teaching, and life together.' },
  '/co-pastor': { title: 'Co-Pastor', description: 'Meet Pastor Faith Danjuma, Co-Pastor, and learn about her leadership at Global Flame Ministry.' },
  '/contact': { title: 'Contact Us', description: 'Get in touch with Global Flame Ministry. Find us at Zarmaganda, Diye, Off Rayfield Road, Jos, Plateau State, Nigeria.' },
  '/core-beliefs': { title: 'Core Beliefs', description: 'Explore the foundational beliefs that guide Global Flame Ministry.' },
  '/counselling': { title: 'Counselling', description: 'Get pastoral care and counselling from Global Flame Ministry. We are here to support you with prayer and guidance.' },
  '/events': { title: 'Events & Gatherings', description: 'Upcoming events, conferences, and gatherings at Global Flame Ministry. Join us for worship and community.' },
  '/give': { title: 'Give', description: 'Support the work of Global Flame Ministry. Online giving is coming soon; give by bank transfer or in person, or contact us about giving.' },
  '/': { title: 'Global Flame Ministry', description: 'Raising a people of power who will manifest the kingdom. Join us for worship, sermons, and community at Global Flame Ministry in Jos, Nigeria.' },
  '/ministries': { title: 'Our Ministries', description: 'Explore the ministries of Global Flame — Daughters of Honour, House of Opera, and more.' },
  '/our-mission': { title: 'Our Mission', description: 'Learn about Global Flame Ministry\'s mission and vision to empower believers and transform communities.' },
  '/our-story': { title: 'Our Story', description: 'Discover the founding story of Global Flame Ministry and how, by the grace of God, it has grown into a global movement.' },
  '/plan-your-visit': { title: 'Plan Your Visit', description: 'Plan your visit to Global Flame Ministry. Learn about our services, location, and how we can welcome you.' },
  '/prayer-request': { title: 'Prayer Requests', description: 'Submit your prayer request to Global Flame Ministry. We believe in the power of prayer.' },
  '/senior-pastor': { title: 'Senior Pastor', description: 'Meet Apostle Danjuma Musa, the Senior Pastor of Global Flame Ministry.' },
  '/sermons': { title: 'Message Archive', description: 'Browse our complete collection of sermon series, teachings, and messages from Global Flame Ministry.' },
  '/youth/about': { title: 'About Youth Community', description: 'Learn about the Global Flame Ministry Youth Community — our vision, mission, and values.' },
  '/youth/activities': { title: 'Youth Activities', description: 'Past and upcoming activities from the Global Flame Ministry Youth Community.' },
  '/youth/announcements': { title: 'Youth Announcements', description: 'Latest announcements and updates for the Global Flame Ministry Youth Community.' },
  '/youth/blog': { title: 'Youth Blog', description: 'Stories, insights, and updates from the Global Flame Ministry Youth Community.' },
  '/youth/contact': { title: 'Youth Contact', description: 'Get in touch with the Global Flame Ministry Youth Community. We\'d love to hear from you.' },
  '/youth/events': { title: 'Youth Events', description: 'Upcoming events and activities for the Global Flame Ministry Youth Community.' },
  '/youth': { title: 'Youth Community', description: 'Global Flame Ministry Youth Community — raising a generation of passionate believers. Join us for events, activities, and fellowship.' },
  '/youth/reviews': { title: 'Youth Testimonies', description: 'Read testimonies and reviews from members of the Global Flame Ministry Youth Community.' },
  '/youth/services': { title: 'Youth Services', description: 'Discover the services and ministries available through the Global Flame Youth Community.' },
  '/youth/team': { title: 'Youth Team', description: 'Meet the leadership team of the Global Flame Ministry Youth Community.' },
};
