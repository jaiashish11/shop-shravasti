import { Link } from 'react-router-dom';
import CategoryIcon from '../components/CategoryIcon';
import HeroArt from '../components/HeroArt';
import Icon from '../components/Icons';
import LocalSeo from '../components/LocalSeo';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useCategories } from '../context/CategoriesContext';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { store } from '../data/store';
import { discountPercent } from '../lib/format';
import { useSeo } from '../lib/seo';

const testimonials = [
  {
    quote:
      'I ordered milk, bread and a diya at 8 in the morning. It reached before my tea was ready. Finally a proper store for our town.',
    name: 'Priya Verma',
    role: 'Bhinga, Shravasti',
    initials: 'PV',
  },
  {
    quote:
      'I wanted something meaningful to take home from Jetavana. The stupa miniature and the hand-painted elephant were wrapped beautifully for my flight.',
    name: 'Tenzin Norbu',
    role: 'Traveller from Bhutan',
    initials: 'TN',
  },
  {
    quote:
      'As a local shopkeeper I know how hard sourcing is. Shop Shravasti delivers the same brands at fair prices, and the admin team actually calls you.',
    name: 'Rahul Jaiswal',
    role: 'Main Market, Shravasti',
    initials: 'RJ',
  },
];

export default function Home() {
  const { products } = useProducts();
  const { categories } = useCategories();
  const { t, categoryName, categoryBlurb } = useLanguage();
  const { user } = useAuth();
  useSeo({
    title: 'Online Shopping, Grocery, Hotel & Real Estate in Shravasti',
    description: 'Shop Shravasti is your local store for grocery, clothes, pooja items, souvenirs, hotel booking and real estate in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich. Order from Katra Bazar, Shravasti.',
    path: '/',
  });

  const bestsellers = products.filter((product) => product.popular).slice(0, 8);
  const souvenirs = products.filter((product) => product.category === 'souvenirs').slice(0, 4);
  const deals = [...products]
    .filter((product) => product.stock > 0 && discountPercent(product.price, product.mrp) > 0)
    .sort(
      (a, b) =>
        discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp),
    )
    .slice(0, 4);

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              {t('hero.eyebrow')}
            </p>
            <h1>
              {t('hero.title')} <em>{t('hero.titleEm')}</em>
            </h1>
            <p className="hero__lede">{t('hero.lede', { time: store.deliveryPromise })}</p>

            <div className="hero__actions">
              <Link to="/shop" className="btn btn--primary btn--lg">
                {t('hero.shopEssentials')} <Icon name="arrow" size={18} />
              </Link>
              <Link to="/shop?category=souvenirs" className="btn btn--ghost btn--lg">
                {t('hero.exploreSouvenirs')}
              </Link>
            </div>

            <div className="hero__meta">
              <span>
                <Icon name="clock" size={16} /> {t('hero.fifteen')}
              </span>
              <span>
                <Icon name="leaf" size={16} /> {t('hero.locally')}
              </span>
              <span>
                <Icon name="shield" size={16} /> {t('hero.cod')}
              </span>
            </div>

            <dl className="hero__stats">
              <div>
                <dt>{categories.length}</dt>
                <dd>{t('hero.statCategories')}</dd>
              </div>
              <div>
                <dt>₹{store.freeDeliveryAbove}+</dt>
                <dd>{t('hero.statFree')}</dd>
              </div>
              <div>
                <dt>100%</dt>
                <dd>{t('hero.statSupport')}</dd>
              </div>
            </dl>
          </div>

          <div className="hero__visual">
            <HeroArt />
          </div>
        </div>

        <div className="container">
          <div className="trust-strip">
            <div className="trust-strip__item">
              <Icon name="clock" size={22} />
              <div>
                <strong>{t('trust.delivery')}</strong>
                <span>{t('trust.deliverySub')}</span>
              </div>
            </div>
            <div className="trust-strip__item">
              <Icon name="leaf" size={22} />
              <div>
                <strong>{t('trust.local')}</strong>
                <span>{t('trust.localSub')}</span>
              </div>
            </div>
            <div className="trust-strip__item">
              <Icon name="truck" size={22} />
              <div>
                <strong>{t('trust.free', { amount: store.freeDeliveryAbove })}</strong>
                <span>{t('trust.freeSub', { fee: store.deliveryFee })}</span>
              </div>
            </div>
            <div className="trust-strip__item">
              <Icon name="shield" size={22} />
              <div>
                <strong>{t('trust.pay')}</strong>
                <span>{t('trust.paySub')}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">{t('home.catEyebrow')}</p>
              <h2>{t('home.catHeading')}</h2>
            </div>
            <Link to="/shop" className="text-link">
              {t('home.viewAll')} <Icon name="arrow" size={15} />
            </Link>
          </div>

          <div className="category-grid">
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/shop?category=${category.id}`}
                className="category-card"
                style={{ '--cat-tint': category.tint, '--cat-accent': category.accent }}
              >
                <CategoryIcon category={category} className="category-card__photo" />
                <span className="category-card__hindi">{category.hindi}</span>
                <strong>{categoryName(category)}</strong>
                <span className="category-card__blurb">{categoryBlurb(category)}</span>
                <span className="category-card__link">
                  {t('home.browse')} <Icon name="arrow" size={13} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">{t('home.bestEyebrow')}</p>
              <h2>{t('home.bestHeading')}</h2>
            </div>
            <Link to="/shop?sort=popular" className="text-link">
              {t('home.shopBest')} <Icon name="arrow" size={15} />
            </Link>
          </div>
          <div className="product-grid">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      <section className="souvenir-section">
        <div className="container">
          <div className="souvenir-head">
            <div>
              <p className="eyebrow eyebrow--light">{t('home.souvEyebrow')}</p>
              <h2>{t('home.souvHeading')}</h2>
              <p>{t('home.souvText')}</p>
            </div>
            <div className="souvenir-head__aside">
              <span className="souvenir-stamp">
                <span>हस्त</span>
                <small>निर्मित</small>
              </span>
              <Link to="/shop?category=souvenirs" className="btn btn--gold">
                {t('home.souvBtn')} <Icon name="arrow" size={16} />
              </Link>
            </div>
          </div>

          <div className="product-grid product-grid--four">
            {souvenirs.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="souvenir-notes">
            <span>
              <Icon name="package" size={17} /> {t('home.giftPack')}
            </span>
            <span>
              <Icon name="sparkle" size={17} /> {t('home.artisans')}
            </span>
            <span>
              <Icon name="mail" size={17} /> {t('home.bulk')}
            </span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">{t('home.dealsEyebrow')}</p>
              <h2>{t('home.dealsHeading')}</h2>
            </div>
            <Link to="/shop?sort=discount" className="text-link">
              {t('home.seeOffers')} <Icon name="arrow" size={15} />
            </Link>
          </div>
          <div className="product-grid product-grid--four">
            {deals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      <section className="story-section">
        <div className="container story-grid">
          <div className="story-card">
            <div className="story-card__pattern" aria-hidden="true" />
            <span className="story-card__hindi" aria-hidden="true">
              श्रावस्ती
            </span>
            <div className="story-card__content">
              <p className="eyebrow eyebrow--light">{t('story.eyebrow')}</p>
              <h2>{t('story.title')}</h2>
              <p>{t('story.p1')}</p>
              <p>{t('story.p2')}</p>
            </div>
          </div>

          <div className="story-points">
            <article>
              <span className="story-points__num">01</span>
              <h3>{t('story.local')}</h3>
              <p>{t('story.localText')}</p>
            </article>
            <article>
              <span className="story-points__num">02</span>
              <h3>{t('story.prices')}</h3>
              <p>{t('story.pricesText')}</p>
            </article>
            <article>
              <span className="story-points__num">03</span>
              <h3>{t('story.travellers')}</h3>
              <p>{t('story.travellersText')}</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <p className="eyebrow">{t('testi.eyebrow')}</p>
              <h2>{t('testi.heading')}</h2>
            </div>
          </div>
          <div className="testimonial-grid">
            {testimonials.map((testimonial) => (
              <figure key={testimonial.name} className="testimonial">
                <div className="testimonial__stars" aria-label="5 out of 5 stars">
                  ★★★★★
                </div>
                <blockquote>“{testimonial.quote}”</blockquote>
                <figcaption>
                  <span className="avatar">{testimonial.initials}</span>
                  <span>
                    <strong>{testimonial.name}</strong>
                    <small>{testimonial.role}</small>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <LocalSeo />

      <section className="visit-band">
        <div className="container">
          <div className="visit-band__inner">
            <div className="visit-band__copy">
              <p className="eyebrow">{t('visit.eyebrow')}</p>
              <h2>{t('visit.title')}</h2>
              <p>{t('visit.text')}</p>
              <div className="visit-band__meta">
                <span>
                  <Icon name="clock" size={15} /> {store.hours}
                </span>
                <span>
                  <Icon name="mail" size={15} /> {store.email}
                </span>
              </div>
            </div>
            <div className="visit-band__actions">
              <a
                href={store.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn--primary"
              >
                <Icon name="pin" size={16} /> {t('visit.directions')}
              </a>
              <a href={`tel:${store.phoneHref}`} className="btn btn--outline">
                <Icon name="phone" size={16} /> {t('visit.call')}
              </a>
              <a
                href={store.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn--outline"
              >
                <Icon name="whatsapp" size={16} /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-band__inner">
          <div>
            <p className="eyebrow eyebrow--light">{t('cta.eyebrow')}</p>
            <h2>
              {user
                ? t('cta.user', { name: user.name.split(' ')[0] })
                : t('cta.guest')}
            </h2>
            <p>{t('cta.text')}</p>
          </div>
          <div className="cta-band__actions">
            <Link to="/shop" className="btn btn--gold btn--lg">
              {t('cta.start')} <Icon name="arrow" size={17} />
            </Link>
            {!user && (
              <Link to="/signup" className="btn btn--ghost-light btn--lg">
                {t('cta.create')}
              </Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
