import { createContext } from 'react'

export interface ToastContextValue {
  toast: (message: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
