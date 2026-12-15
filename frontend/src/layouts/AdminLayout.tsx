import { NavLink, Outlet, useNavigate } from 'react-router-dom'

import { Brand } from '../components/Brand'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/useAuth'
import { useToast } from '../context/useToast'
import { cn } from '../lib/cn'

/** Cabecera de administración + navegación + contenido protegido. */
export function AdminLayout() {
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    toast('Sesión cerrada')
    navigate('/acceso', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-nav">
        <div className="wrap flex h-16 items-center gap-3">
          <Brand to="/" tone="onDark" />
          <span className="hidden border-l border-white/35 pl-3 text-[13px] text-white/80 sm:inline">
            Administración
          </span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-[13px] text-white/80 md:inline">{user?.name}</span>
            <Button size="sm" variant="inverse" onClick={() => navigate('/')}>
              Ver catálogo
            </Button>
            <Button size="sm" variant="inverse" onClick={handleLogout}>
              Cerrar sesión
            </Button>
          </div>
        </div>
        <nav className="wrap flex gap-1 pb-2">
          <TabLink to="/admin" end>
            Productos
          </TabLink>
          <TabLink to="/admin/categorias">Categorías</TabLink>
        </nav>
      </header>

      <main className="wrap flex-1 py-8">
        <Outlet />
      </main>
    </div>
  )
}

function TabLink({ to, end, children }: { to: string; end?: boolean; children: string }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'rounded-btn px-3 py-1.5 text-sm font-semibold transition',
          isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white',
        )
      }
    >
      {children}
    </NavLink>
  )
}
