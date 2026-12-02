import { useEffect, useRef } from 'react';

/** Focus and scroll lifecycle for a keyboard-accessible modal. */
export function useModalFocus(onClose: () => void, onNavigate?: (direction: number) => void) {
  const dialog = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onClose, onNavigate });
  handlers.current = { onClose, onNavigate };
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => [...node.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')].filter(el => el.getClientRects().length > 0);
    (focusable()[0] || node).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); handlers.current.onClose(); return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (handlers.current.onNavigate) { e.preventDefault(); handlers.current.onNavigate(e.key === 'ArrowRight' ? 1 : -1); }
      }
      if (e.key !== 'Tab') return;
      const elements = focusable();
      const first = elements[0], last = elements.at(-1);
      if (!first || !last) { e.preventDefault(); node.focus(); return; }
      if (!node.contains(document.activeElement) || (e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last)) {
        e.preventDefault(); (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = originalOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return dialog;
}
