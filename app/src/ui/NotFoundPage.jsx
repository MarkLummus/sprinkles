// The page for an address the router has no page for (quick 261214-rny), as sketch 021's address-not-found.html
// draws it (R4_NotFound, approved by Mark on look-unknown-address-page; decision 10). It is the State panel's
// fifth variant (sketch 018 decision 46): a Page title, one line and one standalone link Home, with no count
// and no button. A page new in v2.1, so it is library pieces only (COMP-01).
//
// The title takes focus on arrival (sketch 018 decision 30) and nothing is added to the polite region. The
// address is never read or written, so a long or odd one never reaches the page's words (T-261214-rny-01).
// No place is current: no route in PLACES matches an address with no page. The page stands inside the Shell
// (router.jsx), so a device with no copy shows Getting your copy at the address and Start lands here.
import { useEffect, useRef } from 'react';
import { StatePanel } from './library/StatePanel.jsx';
import { TextLink } from './library/TextLink.jsx';

// The board's words, character for character.
const TITLE = 'Page not found';
const LINE = 'Sprinkles has no page at this address.';
const TAB_TITLE = 'Page not found · Sprinkles';

export function NotFoundPage() {
  const titleRef = useRef(null);
  useEffect(() => {
    titleRef.current?.focus();
  });
  // The tab title is set while the page stands and goes back to 'Sprinkles' on the way out, as RecipePage does.
  useEffect(() => {
    document.title = TAB_TITLE;
    return () => {
      document.title = 'Sprinkles';
    };
  });
  return <StatePanel titleRef={titleRef} title={TITLE} body={LINE} actions={<TextLink to="/">Home</TextLink>} />;
}
