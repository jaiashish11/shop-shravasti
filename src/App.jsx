import { Navigate, Route, Routes } from 'react-router-dom';
import EmptyState from './components/EmptyState';
import ProtectedRoute from './components/ProtectedRoute';
import SiteLayout from './components/SiteLayout';
import Account from './pages/Account';
import AdminApp from './pages/AdminApp';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Home from './pages/Home';
import LegalPage from './pages/Legal';
import Login from './pages/Login';
import OrderDetail from './pages/OrderDetail';
import OrderSuccess from './pages/OrderSuccess';
import Orders from './pages/Orders';
import ProductDetail from './pages/ProductDetail';
import Shop from './pages/Shop';
import Signup from './pages/Signup';
import TrackOrder from './pages/TrackOrder';

function NotFound() {
  return (
    <div className="container section">
      <EmptyState
        icon="search"
        title="This page has wandered off"
        text="The link may be old or typed incorrectly. Let's get you back to the shelves."
        actionLabel="Back to the store"
        actionTo="/"
      />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:id" element={<ProductDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route path="track" element={<TrackOrder />} />
        <Route path="privacy" element={<LegalPage topic="privacy" />} />
        <Route path="data-security" element={<Navigate to="/privacy" replace />} />
        <Route path="order-success/:id" element={<OrderSuccess />} />
        <Route
          path="account"
          element={
            <ProtectedRoute>
              <Account />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders"
          element={
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/:id"
          element={
            <ProtectedRoute>
              <OrderDetail />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/admin/*" element={<AdminApp />} />
    </Routes>
  );
}
