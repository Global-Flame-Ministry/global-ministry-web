import SEO from '../components/SEO';
import PastorProfile from '../components/PastorProfile';
import { PullQuote } from '../components/ui/Page';
import { responsive } from '../utils/responsiveImage';

export default function CoPastor() {
  return (
    <>
      <SEO page="/co-pastor" />
      <PastorProfile
        path="/co-pastor"
        role="Co-pastor"
        name="Pastor Faith Danjuma"
        lead="Co-Pastor of Global Flame Ministry and leader of the Daughters of Honour."
        image={responsive('mummy.jpg')}
      >
        <p>
          Pastor Faith Danjuma serves as the Co-Pastor of Global Flame Ministry alongside her husband, Apostle Danjuma Musa. Her name is not
          incidental: faith is both her identity and her ministry. She moves in a remarkable grace for strengthening believers and calling
          out the potential God has placed in every person she meets.
        </p>
        <p>
          Her ministry carries a particular anointing for women’s empowerment, family wholeness and worship. God has used her to raise up
          the <strong>Daughters of Honour</strong> arm of the ministry, a platform dedicated to raising women who are confident in their
          identity in Christ and effective in their spheres of influence, and through her He birthed the annual Royal Priesthood
          International Conference.
        </p>
        <PullQuote cite="Pastor Faith Danjuma">“Your level of thirst will determine the level of water you drink.”</PullQuote>
        <p>
          Her teaching style is direct, compassionate and deeply rooted in Scripture. God has graced her to take complex spiritual truths and
          deliver them in ways that are accessible, practical and transformative.
        </p>
        <p>
          Together with Apostle Danjuma Musa, and by the leading of the Holy Spirit, she serves Global Flame Ministry in a
          balanced, complementary leadership that reflects the heart of God for both men and women in the body of Christ.
        </p>
      </PastorProfile>
    </>
  );
}
