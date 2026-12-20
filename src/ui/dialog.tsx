import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  describedBy?: string;
  className?: string;
  /** Use a bounded overlay when the application owns its own stage, portals or tooltips. */
  mode?: 'native' | 'overlay';
  backdropClassName?: string;
}

function NativeDialog({open, onClose, label, describedBy, className, children}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} className={className || 'momo-dialog'} aria-label={label}
    aria-describedby={describedBy} onCancel={event => {event.preventDefault(); onClose();}}>
    {children}
  </dialog>;
}

const focusable = [
  'button', 'input:not([type="hidden"])', 'textarea', 'select', 'a[href]', '[contenteditable="true"]', '[tabindex]',
].join(',');
const stacks = new WeakMap<Document, HTMLElement[]>();

function Overlay({onClose, label, describedBy, className, backdropClassName, children}: DialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  const dismiss = useRef(onClose);
  useLayoutEffect(() => {dismiss.current = onClose;}, [onClose]);
  useLayoutEffect(() => {
    const box = panel.current!;
    const backdrop = box.parentElement!;
    const doc = box.ownerDocument;
    const previous = doc.activeElement;
    const stack = stacks.get(doc) ?? [];
    const parent = stack.at(-1);
    stack.push(backdrop);
    stacks.set(doc, stack);
    if (parent) parent.inert = true;
    if (!box.contains(previous)) {
      const focus = box.querySelector<HTMLElement>('[data-dialog-focus]:not(:disabled)');
      (focus ?? box).focus({preventScroll:true});
    }
    parent?.setAttribute('aria-hidden','true');

    // A disabled or removed control can send focus back to the document.
    // Only the last overlay handles the next key, after a picker has had its turn.
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || stack.at(-1) !== backdrop || doc.querySelector('dialog[open]')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dismiss.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = Array.from(box.querySelectorAll<HTMLElement>(focusable))
        .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') && el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      const active = doc.activeElement;
      if (!first || !box.contains(active) || active === box || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        ((event.shiftKey ? last : first) ?? box).focus();
      }
    }
    doc.addEventListener('keydown', key);
    return () => {
      doc.removeEventListener('keydown', key);
      const top = stack.at(-1) === backdrop;
      stack.splice(stack.indexOf(backdrop), 1);
      if (!top) return;
      const next = stack.at(-1);
      if (next) {
        next.inert = false;
        next.removeAttribute('aria-hidden');
      }
      if (previous instanceof HTMLElement && previous.isConnected && !box.contains(previous) && !previous.matches(':disabled')) {
        previous.focus({preventScroll:true});
      } else next?.querySelector<HTMLElement>('[aria-modal="true"]')?.focus();
    };
  }, []);
  return <div className={backdropClassName || 'momo-overlay'}
    onClick={event => {event.stopPropagation(); if (event.target === event.currentTarget) onClose();}}>
    <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label}
      aria-describedby={describedBy} className={className || 'momo-dialog'}>
      {children}
    </div>
  </div>;
}

export function Dialog(props: DialogProps) {
  if (props.mode === 'overlay') return props.open ? <Overlay {...props}/> : null;
  return <NativeDialog {...props}/>;
}
