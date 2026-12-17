/**
 * Makes Clerk's SignIn / SignUp card blend into AuthLayout: AuthLayout already
 * shows the title and the "switch to sign up / log in" link, so Clerk's card
 * frame, heading and footer link are hidden.
 *
 * Style objects (not Tailwind classes) are used on purpose: Clerk's own styles
 * outrank Tailwind 4's layered utilities, but inline style objects always apply.
 */
export const clerkEmbeddedElements = {
  rootBox: { width: '100%' },
  cardBox: { width: '100%', boxShadow: 'none', border: 'none', borderRadius: 0, overflow: 'visible' },
  card: { width: '100%', boxShadow: 'none', border: 'none', background: 'transparent', padding: 2, gap: '1.25rem' },
  header: { display: 'none' },
  footer: { background: 'transparent' },
  footerAction: { display: 'none' },
};
