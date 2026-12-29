import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../components/Icons';
import { store } from '../data/store';
import { useSeo } from '../lib/seo';

const EFFECTIVE = '14 December 2026';

const Section = ({ id, title, children }) => (
  <section id={id} className="legal__section">
    <h2>{title}</h2>
    {children}
  </section>
);

/**
 * Privacy and data-security notice for Shop Shravasti.
 *
 * The same document is served at /privacy (and /data-security redirects there) so every footer
 * link leads to the full notice. India's DPDP Act 2023, IT Act 2000 / IT Rules
 * 2021 and the Consumer Protection (E-Commerce) Rules 2020 are reflected here.
 */
export function LegalPage({ topic = 'privacy' }) {
  const location = useLocation();
  useSeo({
    title: topic === 'security' ? 'User Data Security' : 'Privacy Policy',
    description: 'How Shop Shravasti collects, uses and protects customer data in accordance with India’s DPDP Act 2023 and IT Rules 2021.',
    path: topic === 'security' ? '/data-security' : '/privacy',
    robots: topic === 'security' ? 'noindex, follow' : 'index, follow, max-image-preview:large',
  });

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        window.setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      }
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [location.hash, topic]);

  const heading = topic === 'security' ? 'User data security' : 'Privacy policy';

  return (
    <div className="container section legal">
      <header className="legal__head">
        <p className="eyebrow">Shop Shravasti · Legal notice</p>
        <h1>{heading}</h1>
        <p className="legal__lead">
          We collect only what is needed to take your order, deliver it and keep your
          account safe. This notice explains what we collect, why we collect it, who can
          see it and what you can ask us to do with it.
        </p>
        <p className="legal__meta">
          Effective from {EFFECTIVE} · Last updated {EFFECTIVE} · Applies to
          shopshravasti.ikauna.in, shop-shravasti.web.app and our WhatsApp/SMS order updates
        </p>
      </header>

      <nav className="legal__jump" aria-label="On this page">
        <a href="#who-we-are">Who we are</a>
        <a href="#what-we-collect">What we collect</a>
        <a href="#how-we-use">How we use it</a>
        <a href="#sharing">Sharing</a>
        <a href="#your-rights">Your rights</a>
        <a href="#security">Data security</a>
        <a href="#grievance">Grievance contact</a>
      </nav>

      <div className="legal__body">
        <Section id="who-we-are" title="1. Who we are and how to contact us">
          <p>
            Shop Shravasti is a local store run by Jaiswal Vastralaya / Jaiswal General
            Store. For the purposes of the Digital Personal Data Protection Act, 2023
            (DPDP Act), we are the Data Fiduciary responsible for the personal data
            described in this notice.
          </p>
          <address className="legal__address">
            {store.address}
            <br />
            Phone: <a href={`tel:${store.phoneHref}`}>{store.phone}</a>
            <br />
            Email: <a href={`mailto:${store.email}`}>{store.email}</a>
            <br />
            Map: <a href={store.mapsUrl} target="_blank" rel="noreferrer">Find the store</a>
          </address>
        </Section>

        <Section id="what-we-collect" title="2. Personal data we collect">
          <p>We ask for the minimum needed to serve you:</p>
          <ul>
            <li>
              <strong>Account details:</strong> mobile number or email address and a
              password when you sign up. We store a salted password hash, never the
              readable password.
            </li>
            <li>
              <strong>Delivery details (when home delivery is offered):</strong>{' '}
              name, phone number, full address, landmark/pin code and exact location
              coordinates captured at checkout.
            </li>
            <li>
              <strong>Order details:</strong> items, sizes/colours, quantities, bill
              amount, payment choice (cash or UPI at pickup or delivery), order
              status and tracking information.
            </li>
            <li>
              <strong>Preferences:</strong> your selected language, shopping cart and
              recently viewed items, kept in your browser.
            </li>
            <li>
              <strong>Messages you choose to send:</strong> if you ask us to share
              tracking by SMS, WhatsApp or email, we use the details you provide for
              that message only.
            </li>
          </ul>
          <p>
            We do <strong>not</strong> collect Aadhaar numbers, bank card numbers, CVV,
            UPI PINs, precise location or health information. We do not sell your
            personal data.
          </p>
        </Section>

        <Section id="how-we-use" title="3. Why we use your data">
          <ul>
            <li>To create and maintain your account and sign you in.</li>
            <li>To accept, pack, dispatch and deliver your order and to handle returns.</li>
            <li>To send order confirmations and, when you request them, tracking details.</li>
            <li>To show your saved addresses and order history on this device.</li>
            <li>To improve the store layout and product list; we do not use personal data for advertising.</li>
          </ul>
          <p>
            We rely on your consent when you create an account, place an order or ask
            for a notification. You may withdraw consent by writing to us at{' '}
            <a href={`mailto:${store.email}`}>{store.email}</a>, subject to our need to
            keep records for completed orders and legal requirements.
          </p>
        </Section>

        <Section id="sharing" title="4. Who we share data with">
          <ul>
            <li>
              <strong>Store staff:</strong> order and delivery details are used by our
              team only to fulfil and track your order. They are not displayed on the
              public website.
            </li>
            <li>
              <strong>Google Firebase:</strong> our hosting and shared catalogue/order
              database are hosted by Google Cloud/Firebase. Product photos and order
              records are stored there so your order reaches the store and other
              devices stay in sync.
            </li>
            <li>
              <strong>Message and email services:</strong> when you ask for an email,
              SMS or WhatsApp message, your phone number or email address is passed to
              the device messaging app or our email delivery partner for that message.
              We do not run ads through these channels.
            </li>
            <li>
              <strong>Photo sources:</strong> category photos and optional
              assistant-suggested product photos come from open-licensed sources
              such as Openverse and Wikimedia Commons. Their author and licence
              details are shown with the photo where required; those credits are
              public catalogue information, not your personal data.
            </li>
            <li>
              <strong>No other sellers or advertisers:</strong> we do not share your
              contact list, order history or personal data with third-party marketers.
            </li>
          </ul>
          <p>
            Public catalogue data (categories, product names, photos and prices) is
            deliberately visible to everyone. Please do not type personal information
            into product reviews or notes; those fields can be seen by store staff and
            are part of the shared catalogue.
          </p>
        </Section>

        <Section id="your-rights" title="5. Your rights and choices">
          <p>
            Subject to the DPDP Act and other applicable law, you may ask us to:
          </p>
          <ul>
            <li>confirm whether we hold your personal data and give you a summary of it;</li>
            <li>correct inaccurate name, phone, email or address details;</li>
            <li>erase your account data, subject to completed-order records we must keep;</li>
            <li>withdraw consent for notifications at any time.</li>
          </ul>
          <p>
            You can also clear your browser storage for this site to remove the local
            copy of your cart, saved language and session. Send a written request to{' '}
            <a href={`mailto:${store.email}`}>{store.email}</a> or call{' '}
            <a href={`tel:${store.phoneHref}`}>{store.phone}</a>; we will respond within
            the time prescribed by law.
          </p>
        </Section>

        <Section id="security" title="6. User data security">
          <p>
            We use proportionate technical and organisational measures to protect your
            data. No system is perfectly secure, so please keep your password private
            and log out on shared devices.
          </p>
          <ul>
            <li>
              <strong>Encrypted transport:</strong> the site and its data services are
              served over HTTPS.
            </li>
            <li>
              <strong>Password safety:</strong> passwords are never stored in plain
              text; only a salted hash is kept. We do not ask for, store or transmit
              card details, CVV or UPI PINs.
            </li>
            <li>
              <strong>Minimum data:</strong> we ask only for details needed to deliver
              an order. Guest checkout is available if you do not want an account.
            </li>
            <li>
              <strong>Access control:</strong> seller and admin tools are behind a
              staff login; customer account pages require a signed-in session. Shared
              catalogue writes are checked against expected data shapes.
            </li>
            <li>
              <strong>Essential storage only:</strong> we do not use advertising or
              analytics cookies and do not sell behavioural profiles. Your cart and
              language live in `localStorage`; the temporary admin session lives in
              `sessionStorage` and expires when you close the browser tab.
            </li>
            <li>
              <strong>Payment safety:</strong> payment is cash or UPI at pickup or
              delivery, or prepaid UPI before dispatch. We never collect online
              payment credentials on this website.
            </li>
          </ul>
          <p>
            If you believe your account or order data has been misused, contact us
            immediately using the details below so we can investigate and take action.
          </p>
        </Section>

        <Section id="grievance" title="7. Grievance officer and complaints">
          <p>
            For privacy or data-security complaints, contact the store owner, who acts
            as the grievance contact for this website:
          </p>
          <address className="legal__address">
            Jaiswal Vastralaya / Jaiswal General Store
            <br />
            {store.address}
            <br />
            Email: <a href={`mailto:${store.email}`}>{store.email}</a>
            <br />
            Phone: <a href={`tel:${store.phoneHref}`}>{store.phone}</a>
          </address>
          <p>
            Please include your order number or registered mobile/email so we can find
            the relevant records. We aim to acknowledge complaints promptly and resolve
            them within the period required by applicable law.
          </p>
        </Section>

        <Section id="children" title="8. Children's data">
          <p>
            This store is not directed at children under 18. We do not knowingly
            collect personal data from children. If a parent or guardian believes a
            child has shared data with us, please contact us and we will delete it.
          </p>
        </Section>

        <Section id="changes" title="9. Changes to this notice">
          <p>
            We may update this notice when our practices or legal requirements change.
            The effective date at the top of this page will be updated, and the current
            version will always be available from the footer of every page.
          </p>
        </Section>
      </div>

      <div className="legal__foot">
        <p>
          <Icon name="shield" size={16} /> Your data stays with Shop Shravasti. We
          follow India&rsquo;s DPDP Act, 2023, IT Act, 2000 and Consumer Protection
          (E-Commerce) Rules, 2020.
        </p>
        <p className="legal__foot-links">
          <Link to="/privacy">Privacy policy</Link>
          <span aria-hidden="true">·</span>
          <a href="/privacy#security">User data security</a>
          <span aria-hidden="true">·</span>
          <Link to="/">Back to the store</Link>
        </p>
      </div>
    </div>
  );
}

export default LegalPage;
