import SEO from '../components/SEO';
import PastorProfile from '../components/PastorProfile';
import { PullQuote } from '../components/ui/Page';
import { responsive } from '../utils/responsiveImage';

export default function SeniorPastor() {
  return (
    <>
      <SEO page="/senior-pastor" />
      <PastorProfile
        path="/senior-pastor"
        role="Senior pastor"
        name="Apostle Danjuma Musa"
        lead="Founding Senior Pastor of Global Flame Ministry."
        image={responsive('priest.jpeg')}
      >
        <p>
          Apostle Danjuma Musa is the founding Senior Pastor of Global Flame Ministry. Called from a young age into the ministry of the
          Word, he carries a rare combination of apostolic boldness and pastoral warmth: a man equally at home in the place of prayer as
          he is on the platform.
        </p>
        <p>
          His ministry is marked by a deep reverence for the Word of God, a passion for the lost, and an unwavering commitment to raising
          disciples who themselves become leaders. By the anointing of the Holy Spirit, his teaching cuts through the noise of the age and speaks directly to the human spirit.
        </p>
        <PullQuote cite="Apostle Danjuma Musa">“Diligence positions a man for an enviable destiny.”</PullQuote>
        <p>
          By the grace of God, Global Flame Ministry has grown under his leadership from a small gathering into a thriving congregation with
          arms reaching into many areas of ministry. The vision God gave him extends beyond the walls of the church: he sees a global harvest
          and pursues it in the strength of the Holy Spirit.
        </p>
        <p>
          He is married to <strong>Pastor Faith Danjuma</strong>, his faithful partner in ministry and in life. Together, as the Holy Spirit
          leads them, they shepherd Global Flame Ministry with a shared heart for people and an uncompromising love for God.
        </p>
      </PastorProfile>
    </>
  );
}
