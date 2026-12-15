import { BrowserRouter, Route, Routes } from 'react-router-dom'

import { AuthProvider } from './context/AuthProvider'
import { ToastProvider } from './context/ToastProvider'
import { AdminLayout } from './layouts/AdminLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { CategoriesPage } from './pages/admin/CategoriesPage'
import { ProductsPage } from './pages/admin/ProductsPage'
import { CatalogPage } from './pages/public/CatalogPage'
import { ProductDetailPage } from './pages/public/ProductDetailPage'
import { ProtectedRoute } from './routes/ProtectedRoute'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Catálogo público */}
            <Route element={<PublicLayout />}>
              <Route index element={<CatalogPage />} />
              <Route path="producto/:id" element={<ProductDetailPage />} />
            </Route>

            {/* Acceso */}
            <Route path="acceso" element={<LoginPage />} />

            {/* Administración (protegida) */}
            <Route element={<ProtectedRoute />}>
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<ProductsPage />} />
                <Route path="categorias" element={<CategoriesPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
