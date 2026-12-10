/**
 * Shared overlay helpers for sheets, drawers and the phone menu.
 * Keeps body scroll lock reference-counted so nested overlays don't unlock early.
 */

let lockCount = 0;
let previousOverflow = '';

export function lockBodyScroll() {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  lockCount += 1;
}

export function unlockBodyScroll() {
  if (typeof document === 'undefined') return;
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.body.style.overflow = previousOverflow;
  }
}

/** Dispatched when the devis tab is tapped with an empty cart. */
export const BROWSE_CATALOGUE_EVENT = 'prodet:browse-catalogue';

export function requestBrowseCatalogue() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(BROWSE_CATALOGUE_EVENT));
}
