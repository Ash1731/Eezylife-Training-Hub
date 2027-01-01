import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconCheckCircle } from './Icons.jsx';

function normalizeOptions(options = []) {
  return options.map(opt =>
    typeof opt === 'object' && opt !== null
      ? { value: String(opt.value), label: String(opt.label ?? opt.value) }
      : { value: String(opt), label: String(opt) }
  );
}

export default function CustomSelect({
  value,
  onChange,
  options = [],
  ariaLabel,
  placeholder = 'Select…',
  className = '',
  disabled = false,
  size = 'md',
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, minWidth: 160, dropUp: false });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const items = normalizeOptions(options);
  const selected = items.find(i => i.value === String(value)) || null;

  function syncPosition() {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuEstHeight = Math.min(280, items.length * 38 + 14);
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropUp = spaceBelow < menuEstHeight && rect.top > menuEstHeight;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - Math.max(rect.width, 180) - 8);
    setPos({
      top: dropUp ? Math.max(8, rect.top - 6) : Math.min(window.innerHeight - 16, rect.bottom + 6),
      left,
      minWidth: Math.max(rect.width, 170),
      dropUp,
    });
  }

  useEffect(() => {
    if (!open) return;
    syncPosition();
    function onDocDown(e) {
      if (triggerRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onReposition() {
      syncPosition();
    }
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, items.length]);

  function handleSelect(val) {
    setOpen(false);
    if (String(value) !== val) {
      onChange?.(val);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`cselect-trigger size-${size}${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
        onClick={() => {
          if (disabled) return;
          if (!open) syncPosition();
          setOpen(o => !o);
        }}
      >
        <span className="cselect-value">{selected ? selected.label : placeholder}</span>
        <svg className="cselect-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          role="listbox"
          aria-label={ariaLabel}
          className={`cselect-menu${pos.dropUp ? ' is-up' : ''}`}
          style={{
            top: pos.top,
            left: pos.left,
            minWidth: pos.minWidth,
            transform: pos.dropUp ? 'translateY(-100%)' : undefined,
          }}
        >
          {items.map(opt => {
            const isSel = opt.value === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSel}
                className={`cselect-opt${isSel ? ' is-selected' : ''}`}
                onClick={() => handleSelect(opt.value)}
              >
                <span className="cselect-opt-label">{opt.label}</span>
                {isSel && <IconCheckCircle size={14} />}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </>
  );
}
