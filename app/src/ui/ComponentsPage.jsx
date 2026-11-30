// /components (Phase 13, COMP-02): the library's controls, each shown in every designed state as a
// still and once live. A real route in the production build, reached by its address only (D-13);
// it renders in the shell's Outlet like every other route (D-14). The page title, its arrival focus
// and the other boards come in later plans.
import './ComponentsPage.css';
import { ComponentsActions } from './ComponentsActions.jsx';

export function ComponentsPage() {
  return (
    <div className="cp-page">
      <ComponentsActions />
    </div>
  );
}
