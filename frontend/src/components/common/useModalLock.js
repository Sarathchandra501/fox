import { useEffect } from 'react';

let activeModalCount = 0;
let savedHtmlOverflow = '';
let savedBodyOverflow = '';
let savedBodyPaddingRight = '';
let savedBodyOverscroll = '';
let savedHtmlOverscroll = '';

/**
 * Locks background page scrolling without horizontal scrollbar shift,
 * pauses ambient 3D background motion via data-modal-open, and binds Escape key.
 */
export function useModalLock(isOpen, onClose) {
  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    if (activeModalCount === 0) {
      const htmlEl = document.documentElement;
      const bodyEl = document.body;

      savedHtmlOverflow = htmlEl.style.overflow;
      savedBodyOverflow = bodyEl.style.overflow;
      savedBodyPaddingRight = bodyEl.style.paddingRight;
      savedBodyOverscroll = bodyEl.style.overscrollBehavior;
      savedHtmlOverscroll = htmlEl.style.overscrollBehavior;

      const scrollbarWidth = window.innerWidth - htmlEl.clientWidth;
      if (scrollbarWidth > 0) {
        const computedPadding = parseFloat(window.getComputedStyle(bodyEl).paddingRight) || 0;
        bodyEl.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
      }

      htmlEl.style.overflow = 'hidden';
      bodyEl.style.overflow = 'hidden';
      htmlEl.style.overscrollBehavior = 'none';
      bodyEl.style.overscrollBehavior = 'none';
      bodyEl.dataset.modalOpen = 'true';
    }
    activeModalCount += 1;

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      activeModalCount = Math.max(0, activeModalCount - 1);

      if (activeModalCount === 0) {
        const htmlEl = document.documentElement;
        const bodyEl = document.body;
        htmlEl.style.overflow = savedHtmlOverflow;
        bodyEl.style.overflow = savedBodyOverflow;
        bodyEl.style.paddingRight = savedBodyPaddingRight;
        htmlEl.style.overscrollBehavior = savedHtmlOverscroll;
        bodyEl.style.overscrollBehavior = savedBodyOverscroll;
        delete bodyEl.dataset.modalOpen;
      }
      if (previousFocus && document.contains(previousFocus)) {
        previousFocus.focus();
      }
    };
  }, [isOpen, onClose]);
}
