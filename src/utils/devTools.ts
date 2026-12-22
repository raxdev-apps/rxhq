/** SQL, izvoz in diagnostika niso za igralce: vidno lokalno ali z ?dev=1. */
export const SHOW_DEV_TOOLS =
  typeof window !== 'undefined' &&
  (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || new URLSearchParams(window.location.search).has('dev'));
