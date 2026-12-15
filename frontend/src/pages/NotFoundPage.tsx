import { Link } from 'react-router-dom'

import { Button } from '../components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-2 text-2xl font-extrabold">Esta página no existe</h1>
        <p className="mt-2 text-sm text-muted">
          Puede que el enlace esté roto o que el producto ya no esté disponible.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button variant="primary">Volver al catálogo</Button>
        </Link>
      </div>
    </div>
  )
}
