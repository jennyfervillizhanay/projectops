import { useId, useRef, useState, type ReactNode } from 'react';

/** Popover nativo: superficie neutra en la capa superior, fuera del overflow de tarjetas. */
export function ActionMenu({
  label,
  trigger,
  children,
  className = '',
}: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId(),
    button = useRef<HTMLButtonElement>(null),
    popover = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  function show() {
    const el = popover.current!,
      anchor = button.current!;
    if (el.matches(':popover-open')) {
      el.hidePopover();
      return;
    }
    el.showPopover();
    const r = anchor.getBoundingClientRect();
    el.style.left =
      Math.max(8, Math.min(r.right - el.offsetWidth, innerWidth - el.offsetWidth - 8)) + 'px';
    el.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - el.offsetHeight - 8)) + 'px';
    el.querySelector<HTMLElement>('button,a')?.focus();
  }
  return (
    <>
      <button
        ref={button}
        className={'menu-trigger ' + className}
        aria-label={className.includes('profile-trigger') ? undefined : label}
        title={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={show}
      >
        {trigger}
      </button>
      <div
        id={id}
        ref={popover}
        popover="auto"
        className="action-popover"
        onToggle={(e) => setOpen(e.newState === 'open')}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button,a')) popover.current?.hidePopover();
        }}
        onKeyDown={(e) => {
          const items = [
            ...popover.current!.querySelectorAll<HTMLElement>('button:not(:disabled),a'),
          ];
          const i = items.indexOf(document.activeElement as HTMLElement);
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
            e.preventDefault();
            items[
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? items.length - 1
                  : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
            ]?.focus();
          }
        }}
      >
        {children}
      </div>
    </>
  );
}
