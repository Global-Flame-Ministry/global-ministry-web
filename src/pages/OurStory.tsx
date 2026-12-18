import SEO from '../components/SEO';
import { responsive } from '../utils/responsiveImage';
import { aboutNeighbours } from '../content/church';
import { Container, Section } from '../components/ui/Layout';
import { Photo } from '../components/ui/Photo';
import { PageHeader, PageNav, Prose, PullQuote } from '../components/ui/Page';

// Text from the ministry's Our Story page; spelling fixed ("hoepless") and the co-pastor's name
// corrected to Pastor Faith Danjuma.
export default function OurStory() {
  return (
    <>
      <SEO page="/our-story" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }, { to: '/about', label: 'About' }]}
        crumbLabel="Our story"
        eyebrow="Our history"
        title="How Global Flame began"
        lead="From a small gathering hungry for God’s presence to a ministry touching lives across continents."
      />
      <Section>
        <Container>
          <Photo
            image={responsive('daddyandmum.jpeg')}
            alt="Apostle Danjuma Musa and Pastor Faith Danjuma"
            sizes="(min-width: 1280px) 1200px, 100vw"
            ratio="aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9]"
            position="50% 30%"
            priority
          />
          <div className="mt-12 lg:grid lg:grid-cols-12 lg:gap-16">
            <Prose className="lg:col-span-8 lg:col-start-3">
              <p>
                Global Flame Ministry came to birth on 25 December 1999, through the mandate given to its president, Apostle
                Danjuma Musa. It was formally registered with the Corporate Affairs Commission (CAC) in 2007, under the provisions of
                the Companies and Allied Matters Act (CAMA). What began as a small gathering of believers hungry for God’s presence has,
                by the grace of God, grown into a vibrant, multi-faceted ministry touching lives across continents.
              </p>
              <p>
                Led by the Holy Spirit through the apostolic leadership of Apostle Danjuma Musa and Pastor Faith Danjuma, the church
                has consistently pursued one mandate: to ignite the passion of Christ in the hearts of men and women worldwide. Like a flame that refuses to be
                extinguished, Global Flame Ministry has pressed forward through every season, sustained by the help of God.
              </p>

              <h2>The early days</h2>
              <p>
                The ministry was birthed in prayer, and prayer remains its backbone. From the very beginning, the founding leadership
                understood that sustainable impact requires a foundation built not on the ingenuity of man but on the unshakeable Word
                of God.
              </p>
              <p>
                The ministry exists to raise leaders who will manifest the Kingdom of God; to raise strategic prayers over families,
                communities, cities and nations, proclaiming freedom to the captives and the opening of the prison to them that are
                bound.
              </p>
              <p>
                Services were held in modest settings (borrowed halls, open-air grounds, family homes), yet the atmosphere was never
                modest. The presence of God was tangible, the worship was fervent, and the Word of God was preached without compromise.
                The ministry reaches out to the hopeless and needy, orphans and widows in communities, cities and nations, to help them
                become holistically developed as God originally intended for mankind.
              </p>

              <h2>Growing into purpose</h2>
              <p>
                As the congregation grew, so did the mandate. Ministries were raised up to serve distinct needs: daughters were
                empowered through the <strong>Daughters of Honour</strong>, the youth found a home in the <strong>House of Opera</strong>,
                worshippers found their voice in the <strong>Global Choir</strong>, teenagers in the <strong>Flaizers</strong>, children in
                the <strong>Flame Stars</strong>, families found care through the <strong>Home of Love</strong>, and the sick found health
                through the <strong>Mediplex</strong> ministry.
              </p>
              <p>
                Today, Global Flame Ministry is not just a local church. It is a movement, a training ground, a place where ordinary
                people encounter an extraordinary God and are sent out to change their world.
              </p>

              <PullQuote cite="The Global Flame mandate">“Raising a people of power who will manifest the Kingdom.”</PullQuote>
              <PageNav {...aboutNeighbours('/our-story')} />
            </Prose>
          </div>
        </Container>
      </Section>
    </>
  );
}
