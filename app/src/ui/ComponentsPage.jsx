// /components (Phase 13, COMP-02): the library's controls, each shown in every designed state as a
// still and once live. A real route in the production build, reached by its address only (D-13);
// it renders in the shell's Outlet like every other route (D-14). On arrival the Page title takes
// focus once (D-04, CONTRACT section 4, Mark 2026-11-29: a new v2.1 page's title takes focus). The
// other boards come in later plans. The built Page notice is rendered before the page's own root, as
// PageNotice.jsx says, and its announce is the live notice on the page-pieces board (D-06: used as it is).
import { useEffect, useRef } from 'react';
import './ComponentsPage.css';
import { ComponentsActions } from './ComponentsActions.jsx';
import { ComponentsPieces } from './ComponentsPieces.jsx';
import { ComponentsSheet } from './ComponentsSheet.jsx';
import { PageNotice, usePageNotice } from './PageNotice.jsx';
import { Heading } from './library/Heading.jsx';

export function ComponentsPage() {
  const titleRef = useRef(null);
  const [message, announce] = usePageNotice();
  useEffect(() => {
    titleRef.current?.focus();
  }, []);
  return (
    <>
      <PageNotice message={message} />
      <div className="cp-page">
        <Heading kind="page" ref={titleRef}>Components</Heading>
        <ComponentsActions />
        <ComponentsPieces announce={announce} />
        <ComponentsSheet />
      </div>
    </>
  );
}
