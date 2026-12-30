import { Link } from 'react-router-dom';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { store } from '../data/store';

const areas = [
  { name: 'Shravasti City', query: 'Shravasti' },
  { name: 'Ikauna', query: 'Ikauna' },
  { name: 'Bhinga', query: 'Bhinga' },
  { name: 'Balrampur', query: 'Balrampur' },
  { name: 'Bahraich', query: 'Bahraich' },
  { name: 'Katra Bazar', query: 'Katra Bazar' },
  { name: 'Jamunaha', query: 'Jamunaha' },
  { name: 'Jetavana', query: 'Jetavana' },
];

export function buildLocalFaqs(deliveryEnabled = true, prepaidUpiEnabled = true) {
  return [
    {
      q: 'Where is Shop Shravasti located?',
      a: `Shop Shravasti is based at Jaiswal Vastralaya, Jaiswal General Store, Katra Bazar, Shravasti 271805, Uttar Pradesh, India. You can visit us in person, call +91 78956 78378, or order online for ${deliveryEnabled ? 'local delivery' : 'store pickup'}.`,
    },
    ...(deliveryEnabled
      ? [
          {
            q: 'Which areas near Shravasti do you deliver to?',
            a: 'We serve Shravasti City, Ikauna, Bhinga, Katra Bazar, Jamunaha and Jetavana, and take shopping, hotel and property enquiries from Balrampur and Bahraich. Delivery is usually within 15 minutes in the Shravasti area.',
          },
        ]
      : [
          {
            q: 'Where can I collect my Shop Shravasti order?',
            a: 'Orders can be picked up from Jaiswal General Store beside Indian Bank, Katra, Shravasti for grocery items, or Jaiswal Vastralaya, Katra Bazar, Shravasti for other sections. Pickup is usually ready in about 15 minutes.',
          },
        ]),
    {
      q: 'What can I buy from Shop Shravasti?',
      a: `You can order groceries, snacks, dairy and bakery items, beauty and personal care, home and cleaning supplies, clothing, toys, pooja essentials and Shravasti souvenirs. ${deliveryEnabled ? (prepaidUpiEnabled ? 'Cash on delivery and UPI are supported.' : 'Cash on delivery is supported.') : (prepaidUpiEnabled ? 'Pay at the store or by UPI when you collect.' : 'Pay cash at the store when you collect.')}`,
    },
    {
      q: 'Can I enquire about hotels or real estate in Shravasti?',
      a: 'Yes. Our Hotel & Travel and Real Estate sections list local stays, travel help, plots, land, homes and shops for sale or rent in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich. Call or WhatsApp +91 78956 78378 for availability and a site visit.',
    },
    {
      q: 'How do I track my Shop Shravasti order?',
      a: 'Use the Track Order page with your order ID and the phone number used at checkout. You get live order updates, and our team confirms every order by email and SMS.',
    },
  ];
}

export default function LocalSeo() {
  const { deliveryEnabled, prepaidUpiEnabled } = useStoreSettings();
  const localFaqs = buildLocalFaqs(deliveryEnabled, prepaidUpiEnabled);
  return (
    <>
      <section className="local-seo section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Your neighbourhood store</p>
              <h2>Shopping in Shravasti, Ikauna &amp; nearby towns</h2>
            </div>
            <Link to="/shop" className="text-link">
              Browse the full store <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="local-seo__grid">
            <article className="local-seo__card">
              <h3>Local online shopping near you</h3>
              <p>
                Looking for a <strong>shop near me in Shravasti</strong>,{' '}
                <strong>Ikauna</strong>, <strong>Bhinga</strong>,{' '}
                <strong>Balrampur</strong> or <strong>Bahraich</strong>? Shop
                Shravasti brings everyday grocery, clothes, pooja essentials,
                snacks and souvenirs from <strong>Katra Bazar, Shravasti</strong>{' '}
                {deliveryEnabled
                  ? prepaidUpiEnabled
                    ? 'to your doorstep. Order online with cash on delivery or UPI, or visit our store at '
                    : 'to your doorstep. Order online with cash on delivery, or visit our store at '
                  : 'for pickup from our stores in Katra Bazar. Order online and collect at '}
                {store.address}.
              </p>
              <div className="local-seo__links">
                <Link to="/shop?category=grocery">Grocery in Shravasti</Link>
                <Link to="/shop?category=fashion">Clothes &amp; fashion</Link>
                <Link to="/shop?category=pooja">Pooja essentials</Link>
                <Link to="/shop?category=souvenirs">Shravasti souvenirs</Link>
              </div>
            </article>

            <article className="local-seo__card">
              <h3>Hotel &amp; travel help in Shravasti</h3>
              <p>
                Visiting Jetavana, Sankisa or the Buddhist sites? Find{' '}
                <strong>hotel booking in Shravasti</strong>, local stays,
                dharamshalas and travel assistance for pilgrims and tourists in
                Shravasti, Ikauna and Bhinga. Call {store.phone} for real-time
                availability and fair local rates.
              </p>
              <div className="local-seo__links">
                <Link to="/shop?category=hotel">Hotels &amp; travel in Shravasti</Link>
                <Link to="/shop?category=souvenirs">Gifts from the land of the Buddha</Link>
              </div>
            </article>

            <article className="local-seo__card">
              <h3>Real estate &amp; property enquiries</h3>
              <p>
                Exploring <strong>real estate in Shravasti</strong>, plots for
                sale in Ikauna, homes or shops to rent in Bhinga, or property in
                Balrampur and Bahraich? Browse local listings and connect
                directly with our team for verified details and site visits.
              </p>
              <div className="local-seo__links">
                <Link to="/shop?category=realestate">Property in Shravasti</Link>
                <a href={`tel:${store.phoneHref}`}>Call our local team</a>
              </div>
            </article>
          </div>

          <div className="local-seo__areas">
            <strong>Areas we serve:</strong>
            {areas.map((area) => (
              <Link key={area.name} to={`/shop?area=${encodeURIComponent(area.query)}`}>
                Shop in {area.name}
              </Link>
            ))}
          </div>

          <div className="local-seo__nap">
            <strong>Shop Shravasti · Katra Bazar, Shravasti</strong>
            <span>
              {store.address} · <a href={`tel:${store.phoneHref}`}>{store.phone}</a> ·{' '}
              <a href={`mailto:${store.email}`}>{store.email}</a> · Open daily,{' '}
              {store.hours}
            </span>
          </div>
        </div>
      </section>

      <section className="section local-faq">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <p className="eyebrow">Common questions</p>
              <h2>Frequently asked questions</h2>
            </div>
          </div>
          <div className="local-faq__list">
            {localFaqs.map((item) => (
              <details key={item.q} className="local-faq__item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
