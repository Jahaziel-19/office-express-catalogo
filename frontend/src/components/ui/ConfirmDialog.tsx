import { Button } from './Button'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  /** Estilo del botón de confirmación (eliminaciones). */
  danger?: boolean
  /** Cuando es un aviso sin acción: solo muestra «Entendido». */
  dismissOnly?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Diálogo modal de confirmación o aviso para acciones sensibles. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = false,
  dismissOnly = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-30 grid place-items-center bg-[rgba(8,14,40,0.45)] p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-sm rounded-card border border-line bg-surface p-6"
      >
        <h2 className="text-base font-extrabold">{title}</h2>
        <p className="mt-2 text-sm whitespace-pre-line text-muted">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          {dismissOnly ? (
            <Button size="sm" variant="primary" onClick={onCancel}>
              Entendido
            </Button>
          ) : (
            <>
              <Button size="sm" onClick={onCancel}>
                {cancelLabel}
              </Button>
              <Button
                size="sm"
                variant={danger ? 'danger' : 'primary'}
                onClick={onConfirm}
              >
                {confirmLabel}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
