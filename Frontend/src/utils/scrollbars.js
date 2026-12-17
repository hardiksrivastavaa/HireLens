/**
 * Adds the class "is-scrolling" to whatever is being scrolled (the page or an
 * inner box), and removes it shortly after scrolling stops. The CSS in
 * styles/index.css only paints the scrollbar thumb while that class is present.
 */
const HIDE_DELAY_MS = 900;
const timers = new WeakMap();

function onScroll(event) {
  const element = event.target === document ? document.documentElement : event.target;
  if (!(element instanceof Element)) return;

  element.classList.add('is-scrolling');
  clearTimeout(timers.get(element));
  timers.set(
    element,
    setTimeout(() => element.classList.remove('is-scrolling'), HIDE_DELAY_MS),
  );
}

export function enableAutoHideScrollbars() {
  // Scroll events do not bubble, so listen in the capture phase to see every box.
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
}
