// @vitest-environment jsdom
//
// 16-11 (STORE-04, D-08): the This device page as sketch 021's update-needed.html draws it (R4_Behind). The
// page reads the two contexts the Shell fills, so these tests give it their values directly: the Shell's own
// behaviour (the status item, the region, the count) is in Shell.behind.test.jsx. Decision 9 of sketch 021
// adds the block on a device that is not behind (the tick or the ring, no button), shown only once the device
// state is known (`known`): before that, and with no provider, the Page title only.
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

async function mount({
  behind = true,
  shown = false,
  busy = false,
  press = async () => {},
  known = true,
  waiting = 0,
  provider = true,
} = {}) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    const page = (
      <ShellUpdateContext value={{ shown, busy, refused: false, press }}>
        <ThisDevicePage />
      </ShellUpdateContext>
    );
    root.render(
      <MemoryRouter initialEntries={['/this-device']}>
        {provider ? <DeviceStateContext value={{ behind, waiting, known }}>{page}</DeviceStateContext> : page}
      </MemoryRouter>,
    );
  });
  return container;
}

const WITH_BUILD =
  'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.';
const WITHOUT_BUILD =
  'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.';
const UP_TO_DATE = 'Up to date';
const NOTHING_TO_SEND = 'Nothing to send.';
const SAVED_NOT_SENT = 'Saved on this device, not yet sent.';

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

  it('not behind, known, nothing waiting: the tick, "Up to date", "Nothing to send." and no button (sketch 021 decision 9)', async () => {
    const container = await mount({ behind: false, shown: true, known: true, waiting: 0 });
    const title = container.querySelector('h1.sc-h1');
    const block = container.querySelector('.sc-state');
    expect(title.nextElementSibling).toBe(block);
    expect(block.children.length).toBe(2);
    const mark = block.querySelector('svg.sc-state__mark');
    expect(mark.querySelectorAll('path').length).toBe(1);
    expect(mark.querySelector('path').getAttribute('d')).toBe('M5 12.5l4.5 4.5L19 7.5');
    expect(mark.querySelectorAll('circle').length).toBe(0);
    expect(block.querySelector('.sc-lead').textContent).toBe(UP_TO_DATE);
    expect(block.querySelector('.sc-body').textContent).toBe(NOTHING_TO_SEND);
    expect(container.querySelector('.sc-result')).toBeNull();
    expect(container.querySelectorAll('button').length).toBe(0);
    expect(document.activeElement).toBe(title);
  });

  it.each([
    [1, '1 change waiting'],
    [3, '3 changes waiting'],
    [12, '12 changes waiting'],
    [120, '120 changes waiting'],
  ])('not behind, known, %i waiting: the ring, "%s", the saved line and no button', async (waiting, lead) => {
    const container = await mount({ behind: false, shown: true, known: true, waiting });
    const mark = container.querySelector('.sc-state svg.sc-state__mark');
    expect(mark.querySelectorAll('circle').length).toBe(1);
    const circle = mark.querySelector('circle');
    expect([circle.getAttribute('cx'), circle.getAttribute('cy'), circle.getAttribute('r')]).toEqual(['12', '12', '7']);
    expect(mark.querySelectorAll('path').length).toBe(0);
    expect(container.querySelector('.sc-lead').textContent).toBe(lead);
    expect(container.querySelector('.sc-body').textContent).toBe(SAVED_NOT_SENT);
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it('not behind and not known yet, shows the Page title only', async () => {
    const container = await mount({ behind: false, shown: true, known: false, waiting: 3 });
    expect(container.querySelector('h1.sc-h1').textContent).toBe('This device');
    expect(container.querySelector('.sc-state')).toBeNull();
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it('with no DeviceStateContext provider (a build without the central store), shows the Page title only', async () => {
    const container = await mount({ provider: false });
    expect(container.querySelector('h1.sc-h1').textContent).toBe('This device');
    expect(container.querySelector('.sc-state')).toBeNull();
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it('behind with changes waiting still reads "Update needed", not a waiting lead', async () => {
    const container = await mount({ behind: true, waiting: 3 });
    expect(container.querySelector('.sc-lead').textContent).toBe('Update needed');
  });
});
