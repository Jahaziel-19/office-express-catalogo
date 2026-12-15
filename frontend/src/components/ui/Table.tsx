import type { ReactNode } from 'react'

export function Th({ children, className }: { children?: string; className?: string }) {
  return (
    <th
      className={`border-b border-line px-4 py-3 text-left text-[11px] font-bold tracking-[0.06em] whitespace-nowrap text-muted uppercase ${className ?? ''}`}
    >
      {children}
    </th>
  )
}

export function Td({ children }: { children: ReactNode }) {
  return <td className="border-b border-line px-4 py-3 align-middle">{children}</td>
}
