import { Inbox, X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { initials, labels } from '../lib/metrics';
export function Avatar({
  name,
  small = false,
  photo,
}: {
  name: string;
  small?: boolean;
  photo?: string;
}) {
  return (
    <span className={'avatar ' + (small ? 'small' : '')} aria-label={name}>
      {photo ? <img src={photo} alt="" /> : initials(name)}
    </span>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span className={'badge ' + value.toLowerCase()}>
      <i />
      {labels[value] || value}
    </span>
  );
}
export function Progress({ value }: { value: number }) {
  return (
    <div className="progress-wrap">
      <div className="progress">
        <i style={{ width: Math.min(100, value) + '%' }} />
      </div>
      <span>{Math.round(value)} %</span>
    </div>
  );
}
export function Panel({
  title,
  eyebrow,
  action,
  children,
  className = '',
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={'panel ' + className}>
      <div className="panel-heading">
        <div>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Empty({ text = 'No hay resultados para estos filtros.' }: { text?: string }) {
  return (
    <div className="empty">
      <Inbox size={28} />
      <p>{text}</p>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  drawer = false,
  locked = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  drawer?: boolean;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    el.showModal();
    return () => {
      el.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog
      aria-labelledby={titleId}
      className={drawer ? 'drawer' : 'modal'}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
    >
      <div className="modal-header">
        <h2 id={titleId}>{title}</h2>
        <button className="icon-button" aria-label="Cerrar" disabled={locked} onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
