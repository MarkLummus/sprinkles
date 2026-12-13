// @vitest-environment jsdom
//
// 16-11 (STORE-04, D-08): the This device page as sketch 021's update-needed.html draws it (R4_Behind). The
// page reads the two contexts the Shell fills, so these tests give it their values directly: the Shell's own
// behaviour (the status item, the region, the count) is in Shell.behind.test.jsx.
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { ThisDevicePage } from './ThisDevicePage.jsx';
import { DeviceStateContext } from './deviceStateContext.js';
import { ShellUpdateContext } from './shellUpdate.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let current = null;
afterEach(async () => {
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
});

async function mount({ behind = true, shown = false, busy = false, press = async () => {} } = {}) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={['/this-device']}>
        <DeviceStateContext value={{ behind, waiting: 0 }}>
          <ShellUpdateContext value={{ shown, busy, refused: false, press }}>
            <ThisDevicePage />
          </ShellUpdateContext>
        </DeviceStateContext>
      </MemoryRouter>,
    );
  });
  return container;
}

const WITH_BUILD =
  'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.';
const WITHOUT_BUILD =
  'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.';

describe('the This device page (decision 44, R4_Behind)', () => {
  it('is a Reading layout with no date line: the title, then the State block', async () => {
    const container = await mount();
    expect(container.querySelector('.sc-read').classList.contains('sc-read--undated')).toBe(true);
    expect(container.querySelector('.sc-date')).toBeNull();
    expect(container.querySelector('h1.sc-h1').textContent).toBe('This device');
    expect(container.querySelector('.sc-state')).not.toBeNull();
  });

  it('with an offered build shows the Update detail, the attention mark, the lead and the button', async () => {
    const container = await mount({ shown: true });
    expect(container.querySelector('.sc-lead').textContent).toBe('Update needed');
    expect(container.querySelector('.sc-body').textContent).toBe(WITH_BUILD);
    expect(container.querySelector('.sc-state svg')).not.toBeNull();
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons.map((button) => button.textContent)).toEqual(['Update']);
  });

  it('without an offered build shows the not-here-yet detail and no button', async () => {
    const container = await mount({ shown: false });
    expect(container.querySelector('.sc-body').textContent).toBe(WITHOUT_BUILD);
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it("this page's Update is the Shell's one press, and reads Updating when the Shell is busy", async () => {
    const press = vi.fn(async () => {});
    const container = await mount({ shown: true, press });
    await act(async () => container.querySelector('button').click());
    expect(press).toHaveBeenCalledTimes(1);

    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    const busyContainer = await mount({ shown: true, busy: true, press });
    const button = busyContainer.querySelector('button');
    expect(button.textContent).toBe('Updating');
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('takes focus on the title on arrival', async () => {
    const container = await mount();
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
  });

  it('when the device is not behind, shows the Page title only', async () => {
    const container = await mount({ behind: false, shown: true });
    expect(container.querySelector('h1.sc-h1').textContent).toBe('This device');
    expect(container.querySelector('.sc-state')).toBeNull();
    expect(container.querySelectorAll('button').length).toBe(0);
  });
});
