import { Link } from 'react-router-dom';
import { useCategories } from '../context/CategoriesContext';
import { store } from '../data/store';
import BrandMark from './BrandMark';
import Icon from './Icons';

export default function Footer() {
  const { categories } = useCategories();
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand brand--footer">
            <BrandMark size={52} />
            <span className="brand__copy">
              <span className="brand__name">Shop Shravasti</span>
              <span className="brand__hindi">{store.hindiName}</span>
            </span>
          </Link>
          <p>
            A hyperlocal store for the people and travellers of Shravasti — everyday
            essentials, local craft and thoughtful souvenirs, delivered with care.
          </p>
          <div className="footer-badges">
            <span>
              <Icon name="clock" size={15} /> {store.deliveryPromise} delivery
            </span>
            <span>
              <Icon name="shield" size={15} /> Secure checkout
            </span>
          </div>
        </div>

        <div className="footer-col">
          <h3>Shop by category</h3>
          <ul>
            {categories.map((category) => (
              <li key={category.id}>
                <Link to={`/shop?category=${category.id}`}>{category.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h3>Your account</h3>
          <ul>
            <li>
              <Link to="/account">My account</Link>
            </li>
            <li>
              <Link to="/orders">My orders</Link>
            </li>
            <li>
              <Link to="/track">Track an order</Link>
            </li>
            <li>
              <Link to="/signup">Create account</Link>
            </li>
            <li>
              <Link to="/cart">Shopping cart</Link>
            </li>
          </ul>
        </div>

        <div className="footer-col footer-col--contact">
          <h3>Visit or call us</h3>
          <p>
            <a href={store.mapsUrl} target="_blank" rel="noreferrer">
              <Icon name="pin" size={15} /> {store.address}
            </a>
          </p>
          <p>
            <a href={`tel:${store.phoneHref}`}>
              <Icon name="phone" size={15} /> {store.phone}
            </a>
          </p>
          <p>
            <a href={`mailto:${store.email}`}>
              <Icon name="mail" size={15} /> {store.email}
            </a>
          </p>
          <p>
            <a href={store.whatsappUrl} target="_blank" rel="noreferrer">
              <Icon name="whatsapp" size={15} /> WhatsApp us
            </a>
          </p>
          <p className="muted">
            <Icon name="clock" size={15} /> {store.hours}
          </p>
          <p>
            <a
              className="footer-directions"
              href={store.mapsUrl}
              target="_blank"
              rel="noreferrer"
            >
              Get directions <Icon name="arrow" size={13} />
            </a>
          </p>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>
          © {year} Shop Shravasti. Made with <span aria-hidden="true">♥</span> in
          Shravasti, Uttar Pradesh.
        </p>
        <p className="footer-bottom__links">
          <span>UPI</span>
          <span>Cash on delivery</span>
          <Link to="/admin">Store admin</Link>
        </p>
      </div>
    </footer>
  );
}
