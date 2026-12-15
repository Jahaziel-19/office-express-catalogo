/** Utilidades de formato (moneda y fechas) para la interfaz. */

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
})

/** Formatea un precio (string o número) como moneda MXN. Devuelve "—" si no hay valor. */
export function formatMoney(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  const num = typeof value === 'number' ? value : Number(value)
  if (Number.isNaN(num)) return '—'
  return currency.format(num)
}
