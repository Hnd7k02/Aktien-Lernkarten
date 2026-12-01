/**
 * Bottom sheet as a modal dialog: backdrop, title, close button. Focus goes to the close button
 * and back to where it came from; Escape closes. The app makes everything behind it inert.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';
import { IconClose } from './icons';

interface Props {
  title: string;
  /** The title is for assistive technology only (the content names itself). */
  hideTitle?: boolean;
  onClose: () => void;
  class?: string;
  children: ComponentChildren;
}

export default function Sheet({ title, hideTitle = false, onClose, class: cls, children }: Props) {
  const titleId = `sheet-${useId()}`;
  const closeRef = useRef<HTMLButtonElement>(null);
  // The latest onClose, without re-running the effect (and moving focus) on every render.
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  return (
    <>
      <div class="sheet-backdrop" onClick={() => close.current()} aria-hidden="true" />
      <section
        class={`sheet${cls ? ` ${cls}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div class="sheet-grabber" aria-hidden="true" />
        <div class="sheet-head">
          <h2 class={hideTitle ? 'sr-only' : 'sheet-title'} id={titleId}>
            {title}
          </h2>
          <button
            type="button"
            class="icon-btn"
            aria-label="Schliessen"
            ref={closeRef}
            onClick={() => close.current()}
          >
            <IconClose size={20} />
          </button>
        </div>
        {children}
      </section>
    </>
  );
}
