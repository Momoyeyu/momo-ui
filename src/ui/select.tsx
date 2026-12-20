import {useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent} from 'react';
import type {Choice} from './combobox.js';
import {Button} from './primitives.js';
import {usePopupPosition} from './usePopupPosition.js';

export interface SelectProps {
  label?: string;
  value: string;
  options: readonly Choice[];
  disabled?: boolean;
  id?: string;
  onChange(value: string): void;
  classes?: {root?: string; trigger?: string; arrow?: string; panel?: string; option?: string};
}

/** One tab stop. The trigger retains focus while arrow keys explore the list. */
export function Select({label, value, options, onChange, disabled, id, classes = {}}: SelectProps) {
  const root = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [index, highlight] = useState<number | null>(null);
  const open = index !== null && !disabled && !!options.length;
  const active = Math.min(index ?? 0, options.length - 1);
  const selected = options.findIndex(o => o.value === value);
  const current = options[selected]?.label ?? value;
  const show = () => highlight(Math.max(0, selected));
  const close = () => highlight(null);
  function pick(option: Choice) {
    close();
    onChange(option.value);
  }

  usePopupPosition(open, root, popup, 220, options.length);
  useLayoutEffect(() => {
    if (open) popup.current?.querySelector<HTMLElement>('[data-highlighted]')?.scrollIntoView({block:'nearest'});
  }, [open, active]);
  useEffect(() => {
    if (!open) { close(); return; }
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) close();
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.nativeEvent.isComposing) return;
    if (!open) {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        show();
      }
      return;
    }
    switch (event.key) {
      case 'Escape': event.stopPropagation(); close(); break;
      case 'Tab': close(); return;
      case 'Home': highlight(0); break;
      case 'End': highlight(options.length - 1); break;
      case 'ArrowUp': highlight(Math.max(0, active - 1)); break;
      case 'ArrowDown': highlight(Math.min(options.length - 1, active + 1)); break;
      case ' ':
      case 'Enter': pick(options[active]); break;
      default: return;
    }
    event.preventDefault();
  }

  return <div className={classes.root ?? 'momo-select'} ref={root} data-open={open || undefined}
    onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node | null)) close();}}>
    <Button id={id} variant="bare" className={classes.trigger ?? 'momo-select-trigger'}
      aria-label={label ? label + ' · ' + current : undefined}
      disabled={disabled || !options.length} aria-expanded={open} aria-haspopup="listbox"
      aria-controls={open ? listId : undefined}
      onClick={open ? close : show} onKeyDown={navigate}>
      <span title={current}>{current}</span><span className={classes.arrow ?? 'momo-select-arrow'} aria-hidden="true"/>
    </Button>
    {open && <div className={classes.panel ?? 'momo-select-list'} ref={popup}
      id={listId} role="listbox" aria-label={label ?? current} aria-activedescendant={listId + '-' + active}>
      {options.map((option,i)=><Button key={option.value} id={listId + '-' + i}
        variant="bare" tabIndex={-1} role="option" aria-selected={option.value === value}
        title={option.label} className={classes.option ?? 'momo-select-option'}
        data-highlighted={i === active || undefined}
        onMouseMove={()=>highlight(i)} onMouseDown={event=>event.preventDefault()}
        onClick={()=>pick(option)}>{option.label}</Button>)}
    </div>}
  </div>;
}
