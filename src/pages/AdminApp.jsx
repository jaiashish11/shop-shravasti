import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from '../components/admin/AdminLayout';
import AdminLogin from '../components/admin/AdminLogin';
import { isAdminAuthed } from '../lib/admin';
import AdminCustomers from './admin/AdminCustomers';
import AdminDashboard from './admin/AdminDashboard';
import AdminOrderDetail from './admin/AdminOrderDetail';
import AdminOrders from './admin/AdminOrders';
import AdminProducts from './admin/AdminProducts';
import AdminSeller from './admin/AdminSeller';

export default function AdminApp() {
  const [authed, setAuthed] = useState(() => isAdminAuthed());

  useEffect(() => {
    for (const name of ['robots', 'googlebot']) {
      let meta = document.head.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        document.head.appendChild(meta);
      }
      meta.setAttribute('name', name);
      meta.setAttribute('content', 'noindex, nofollow, noarchive');
    }
  }, []);

  if (!authed) {
    return <AdminLogin onSuccess={() => setAuthed(true)} />;
  }

  return (
    <AdminLayout onLogout={() => setAuthed(false)}>
      <Routes>
        <Route index element={<AdminDashboard />} />
        <Route path="seller" element={<AdminSeller />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:id" element={<AdminOrderDetail />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
}
