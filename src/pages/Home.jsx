import { Link } from 'react-router-dom';
import CategoryIcon from '../components/CategoryIcon';
import HeroArt from '../components/HeroArt';
import Icon from '../components/Icons';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { categories, featuredCategoryIds, getCategory } from '../data/categories';
import { store } from '../data/store';
import { discountPercent } from '../lib/format';

const categoryHighlights = featuredCategoryIds
  .map((id) => getCategory(id))
  .filter(Boolean);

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
  const { user } = useAuth();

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
              श्रावस्ती · उत्तर प्रदेश
            </p>
            <h1>
              Your city&rsquo;s own <em>quick store.</em>
            </h1>
            <p className="hero__lede">
              Groceries, clothes, toys and sacred souvenirs from the land of the
              Buddha — plus hotel stays and property listings. Handpicked locally,
              delivered in {store.deliveryPromise}.
            </p>

            <div className="hero__actions">
              <Link to="/shop" className="btn btn--primary btn--lg">
                Shop essentials <Icon name="arrow" size={18} />
              </Link>
              <Link to="/shop?category=souvenirs" className="btn btn--ghost btn--lg">
                Explore souvenirs
              </Link>
            </div>

            <div className="hero__meta">
              <span>
                <Icon name="clock" size={16} /> 15-minute promise
              </span>
              <span>
                <Icon name="leaf" size={16} /> Locally sourced
              </span>
              <span>
                <Icon name="shield" size={16} /> COD &amp; UPI
              </span>
            </div>

            <dl className="hero__stats">
              <div>
                <dt>{categories.length}</dt>
                <dd>carefully curated categories</dd>
              </div>
              <div>
                <dt>₹{store.freeDeliveryAbove}+</dt>
                <dd>orders get free delivery</dd>
              </div>
              <div>
                <dt>100%</dt>
                <dd>local, human support</dd>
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
                <strong>Lightning delivery</strong>
                <span>Average 15 minutes in town</span>
              </div>
            </div>
            <div className="trust-strip__item">
              <Icon name="leaf" size={22} />
              <div>
                <strong>From local shelves</strong>
                <span>Supporting Shravasti families</span>
              </div>
            </div>
            <div className="trust-strip__item">
              <Icon name="truck" size={22} />
              <div>
                <strong>Free above ₹{store.freeDeliveryAbove}</strong>
                <span>Small ₹{store.deliveryFee} fee below that</span>
              </div>
            </div>
            <div className="trust-strip__item">
              <Icon name="shield" size={22} />
              <div>
                <strong>Pay your way</strong>
                <span>Cash on delivery or UPI</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Everything for home &amp; heart</p>
              <h2>Shop by category</h2>
            </div>
            <Link to="/shop" className="text-link">
              View all products <Icon name="arrow" size={15} />
            </Link>
          </div>

          <div className="category-grid">
            {categoryHighlights.map((category) => (
              <Link
                key={category.id}
                to={`/shop?category=${category.id}`}
                className="category-card"
                style={{ '--cat-tint': category.tint, '--cat-accent': category.accent }}
              >
                <CategoryIcon category={category} className="category-card__photo" />
                <span className="category-card__hindi">{category.hindi}</span>
                <strong>{category.name}</strong>
                <span className="category-card__blurb">{category.blurb}</span>
                <span className="category-card__link">
                  Browse <Icon name="arrow" size={13} />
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
              <p className="eyebrow">Loved in every mohalla</p>
              <h2>Bestsellers this week</h2>
            </div>
            <Link to="/shop?sort=popular" className="text-link">
              Shop bestsellers <Icon name="arrow" size={15} />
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
              <p className="eyebrow eyebrow--light">For travellers &amp; collectors</p>
              <h2>Take a little Shravasti home</h2>
              <p>
                Jetavana, Anandabodhi and the quiet lanes of Shravasti have drawn
                seekers for centuries. Our souvenirs are made or finished by local
                artisans, and packed to travel.
              </p>
            </div>
            <div className="souvenir-head__aside">
              <span className="souvenir-stamp">
                <span>हस्त</span>
                <small>निर्मित</small>
              </span>
              <Link to="/shop?category=souvenirs" className="btn btn--gold">
                Browse all souvenirs <Icon name="arrow" size={16} />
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
              <Icon name="package" size={17} /> Travel-safe gift packing
            </span>
            <span>
              <Icon name="sparkle" size={17} /> Made by local artisans
            </span>
            <span>
              <Icon name="mail" size={17} /> Ask us for bulk gifting
            </span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Value of the week</p>
              <h2>Big savings on everyday brands</h2>
            </div>
            <Link to="/shop?sort=discount" className="text-link">
              See all offers <Icon name="arrow" size={15} />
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
              <p className="eyebrow eyebrow--light">Our roots</p>
              <h2>Born here. Built for here.</h2>
              <p>
                Shravasti is where the Buddha spent many rains. It is also where our
                families buy their atta, where children choose their first toys, and
                where travellers look for one honest keepsake.
              </p>
              <p>
                Shop Shravasti brings all of that into one dependable, modern store —
                without losing the warmth of a local bazaar.
              </p>
            </div>
          </div>

          <div className="story-points">
            <article>
              <span className="story-points__num">01</span>
              <h3>Local first</h3>
              <p>
                We stock from Shravasti and nearby mandis, dairies and craft clusters
                wherever we can.
              </p>
            </article>
            <article>
              <span className="story-points__num">02</span>
              <h3>Fair, clear prices</h3>
              <p>
                MRP, discount and delivery fee are shown upfront. No surprise charges
                at checkout.
              </p>
            </article>
            <article>
              <span className="story-points__num">03</span>
              <h3>Care for travellers</h3>
              <p>
                Souvenirs are packed for the journey, with stories and care notes
                included in every order.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <p className="eyebrow">From our neighbours</p>
              <h2>Loved by locals &amp; travellers</h2>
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

      <section className="visit-band">
        <div className="container">
          <div className="visit-band__inner">
            <div className="visit-band__copy">
              <p className="eyebrow">Come say namaste</p>
              <h2>Visit our store in Katra Bazar</h2>
              <p>
                Jaiswal Vastralaya, Jaiswal General Store, Katra Bazar, Shravasti
                271805 — right
                in the heart of town. Call, message or drop by; we are happy to help you
                pick the perfect souvenir.
              </p>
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
                <Icon name="pin" size={16} /> Get directions
              </a>
              <a href={`tel:${store.phoneHref}`} className="btn btn--outline">
                <Icon name="phone" size={16} /> Call store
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
            <p className="eyebrow eyebrow--light">Ready when you are</p>
            <h2>{user ? `Welcome back, ${user.name.split(' ')[0]}.` : 'Your first order is waiting.'}</h2>
            <p>
              Create an account to save addresses and follow every order — or check
              out as a guest in under a minute.
            </p>
          </div>
          <div className="cta-band__actions">
            <Link to="/shop" className="btn btn--gold btn--lg">
              Start shopping <Icon name="arrow" size={17} />
            </Link>
            {!user && (
              <Link to="/signup" className="btn btn--ghost-light btn--lg">
                Create an account
              </Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
