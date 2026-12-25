import { expect, Page, test } from '@playwright/test';

for (const layout of [
  { name: 'desktop', viewport: { width: 1440, height: 1000 } },
  { name: 'mobile', viewport: { width: 390, height: 844 } }
]) {
  test(`two members coordinate and confirm a book exchange on ${layout.name}`, async ({ browser }, testInfo) => {
    const proposer = await browser.newContext({ viewport: layout.viewport, timezoneId: 'UTC' });
    const recipient = await browser.newContext({ viewport: layout.viewport, timezoneId: 'UTC' });
    const alice = await proposer.newPage();
    const bob = await recipient.newPage();
    const offers = [
      { id: 'a-copy', owner: 'alice', title: 'Practical Algorithms', author: 'A. Reader', grade: 'GOOD',
        declaredValue: 16, damageNotes: 'Light highlighting', pickupArea: 'North Campus', edition: '2nd',
        isbn: '', hasPhoto: false, status: 'AVAILABLE' },
      { id: 'b-copy', owner: 'bob', title: 'Design Patterns', author: 'B. Reader', grade: 'LIKE_NEW',
        declaredValue: 22, damageNotes: '', pickupArea: 'Central Campus', edition: '',
        isbn: '', hasPhoto: false, status: 'AVAILABLE' }
    ];
    const [first, second] = offers;
    let status = 'PROPOSED';
    let created = false;
    let pickup: { place: string; at: string; zone: string; proposedByMe: boolean; version: number } | null = null;
    const confirmed = new Set<string>();
    const now = Date.now();
    const timestamp = new Date(now).toISOString();
    const pickupAt = new Date(now + 3_600_000).toISOString().slice(0, 16);
    const baseURL = testInfo.project.use.baseURL as string;

    async function login(page: Page, member: string) {
      await page.addInitScript(user => {
        localStorage.setItem('access_token', 'test-token');
        localStorage.setItem('authenticated_user', JSON.stringify({ userId: user, fullName: user, role: 'STUDENT' }));
      }, member);
      await page.route('**/api/book-sharing/**', async route => {
        const url = new URL(route.request().url());
        const path = url.pathname.replace('/api/book-sharing/', '');
        const mine = (offer: typeof first) => ({ ...offer, mine: offer.owner === member });
        if (path === 'matching-rules') {
          return route.fulfill({ json: { enabled: true, valueWarningPercent: 20, maximumGradeDistance: 1 } });
        }
        const summary = {
          id: 'swap-1', offeredTitle: first.title, requestedTitle: second.title, status,
          incoming: member === 'bob', updatedAt: timestamp
        };
        if (path === 'offers') {
          const list = url.searchParams.has('mine') ? offers.filter(offer => offer.owner === member) : offers;
          return route.fulfill({ json: list.map(mine) });
        }
        const offer = offers.find(item => path === `offers/${item.id}`);
        if (offer) return route.fulfill({ json: mine(offer) });
        if (path === 'exchanges' && route.request().method() === 'GET') {
          return route.fulfill({ json: created ? [summary] : [] });
        }
        if (path === 'exchanges') {
          expect(route.request().postDataJSON()).toEqual({ offeredCopyId: first.id, requestedCopyId: second.id });
          created = true;
        } else if (path.endsWith('/accept')) {
          expect(member).toBe('bob');
          expect(route.request().postDataJSON()).toEqual({ termsVersion: 1 });
          status = 'AGREED';
          first.status = second.status = 'HELD';
        } else if (path.endsWith('/pickup')) {
          const body = route.request().postDataJSON();
          expect(body.pickupVersion).toBe(0);
          pickup = { place: body.place, at: body.at, zone: body.zone, proposedByMe: true, version: 1 };
        } else if (path.endsWith('/approve-pickup')) {
          expect(member).toBe('bob');
          expect(route.request().postDataJSON()).toEqual({ pickupVersion: 1 });
          status = 'SCHEDULED';
        } else if (path.endsWith('/confirm')) {
          expect(route.request().postDataJSON()).toEqual({ pickupVersion: 1 });
          confirmed.add(member);
          if (confirmed.size === 2) {
            status = 'COMPLETED';
            first.status = second.status = 'EXCHANGED';
          }
        }
        const actions: string[] = [];
        if (status === 'PROPOSED' && member === 'bob') actions.push('accept', 'cancel', 'counter');
        if (status === 'AGREED') actions.push('proposePickup', 'cancel', 'report');
        if (status === 'AGREED' && pickup && member === 'bob') actions.push('approvePickup');
        if (status === 'SCHEDULED' && !confirmed.has(member)) actions.push('confirm', 'report');
        return route.fulfill({ json: {
          ...summary, status, offeredCopy: mine(first), requestedCopy: mine(second), termsVersion: 1, actions,
          otherMemberName: member === 'alice' ? 'Bob Reader' : 'Alice Reader',
          myAcceptedAt: member === 'alice' || status !== 'PROPOSED' ? timestamp : null,
          otherAcceptedAt: member === 'bob' || status !== 'PROPOSED' ? timestamp : null,
          pickup: pickup ? { ...pickup, proposedByMe: member === 'alice' } : null, pickupVersion: pickup?.version ?? 0,
          myConfirmedAt: confirmed.has(member) ? timestamp : null,
          otherConfirmedAt: confirmed.has(member === 'alice' ? 'bob' : 'alice') ? timestamp : null,
          comparison: { difference: 6, valueWarning: true, gradeWarning: true, currency: 'USD', valueWarningPercent: 20 }
        } });
      });
    }

    async function capture(page: Page, name: string) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: testInfo.outputPath(`${name}.png`), fullPage: name !== '03-confirm-handoff', animations: 'disabled'
      });
    }

    await login(alice, 'alice');
    await login(bob, 'bob');
    await alice.goto(`${baseURL}/book-sharing`);
    await alice.getByRole('link', { name: 'Design Patterns', exact: true }).click();
    await alice.getByLabel('Your copy').selectOption(first.id);
    await expect(alice.getByText('Estimated value difference $6.00')).toBeVisible();
    await alice.getByRole('button', { name: 'Send proposal' }).click();
    await expect(alice.getByText('Awaiting agreement', { exact: true })).toBeVisible();

    await bob.goto(`${baseURL}/book-sharing/exchanges`);
    await bob.getByRole('link', { name: 'View exchange' }).click();
    await expect(bob.getByRole('heading', { name: 'Compare copies' })).toBeVisible();
    await capture(bob, '01-compare-copies');
    await bob.getByRole('button', { name: 'Accept exchange' }).click();
    await alice.getByRole('button', { name: 'Refresh' }).click();
    await alice.getByRole('button', { name: 'Suggest pickup' }).click();
    await alice.getByLabel('Public meeting place').fill('Central Library lobby');
    await alice.getByLabel('Pickup time (UTC)').fill(pickupAt);
    await alice.getByRole('button', { name: 'Send pickup proposal' }).click();
    await expect(alice.getByText('Waiting for the other member to approve.')).toBeVisible();
    await bob.getByRole('button', { name: 'Refresh' }).click();
    await expect(bob.getByRole('button', { name: 'Approve pickup' })).toBeVisible();
    await capture(bob, '02-coordinate-pickup');
    await bob.getByRole('button', { name: 'Approve pickup' }).click();
    await bob.getByRole('button', { name: 'Confirm handoff' }).click();
    const dialog = bob.getByRole('dialog', { name: 'Confirm handoff' });
    await expect(dialog.getByRole('button', { name: 'Go back' })).toBeFocused();
    await capture(bob, '03-confirm-handoff');
    await dialog.getByRole('button', { name: 'Confirm receipt' }).click();
    await expect(bob.getByRole('heading', { name: 'Waiting for the other member' })).toBeVisible();
    await capture(bob, '04-waiting-for-confirmation');
    await alice.getByRole('button', { name: 'Refresh' }).click();
    await alice.getByRole('button', { name: 'Confirm handoff' }).click();
    await alice.getByRole('button', { name: 'Confirm receipt' }).click();
    await expect(alice.getByRole('heading', { name: 'Exchange complete' })).toBeVisible();
    await capture(alice, '05-exchange-complete');
    await proposer.close();
    await recipient.close();
  });
}
