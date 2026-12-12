import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Dialog({ title, close, children }: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={close}>
    <div className="dialog-top">
      <h2 id="modal-title">{title}</h2>
      <button className="icon-btn" aria-label="بستن" onClick={close}><X /></button>
    </div>
    {children}
  </dialog>
}

export function Confirm({ title, children, accept, cancel, label = 'حذف' }: {
  title: string
  children: ReactNode
  accept: () => void
  cancel: () => void
  label?: string
}) {
  return <Dialog title={title} close={cancel}>
    <p>{children}</p>
    <div className="actions">
      <button className="button secondary" onClick={cancel}>انصراف</button>
      <button className="button danger" onClick={accept}>{label}</button>
    </div>
  </Dialog>
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return <section className="panel empty">
    <span className="empty-icon">{icon}</span>
    <h2>{title}</h2>
    {children}
  </section>
}

export const deckLink = (id: string) => '#deck/' + encodeURIComponent(id)
