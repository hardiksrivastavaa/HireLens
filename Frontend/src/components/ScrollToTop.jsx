import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Stop the browser from restoring the old scroll position on refresh or back/forward.
if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual';
}

/**
 * Scrolls the window to the top whenever the page (URL path) changes,
 * so every page opens at the top. Renders nothing.
 */
export default function ScrollToTop() {
  const { pathname } = useLocation();

  // useLayoutEffect runs before the browser paints, so the old position never flashes.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}
