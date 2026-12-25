import { expect, test } from '@playwright/test';

test('admin edits the pilot group and previews configured matching warnings', async ({ page }) => {
  const admin = {
    id: 'admin-1', fullName: 'Library Admin', email: 'admin@example.test', role: 'ADMIN'
  };
  const candidate = {
    id: 'member-1', fullName: 'Jordan Reader', email: 'jordan@example.test', role: 'STUDENT'
  };
  let enabled = true;
  let valueWarningPercent = 20;
  let maximumGradeDistance = 1;
  let memberIds: string[] = [];
  let saved = false;

  await page.addInitScript(user => {
    localStorage.setItem('access_token', 'admin-test-token');
    localStorage.setItem('authenticated_user', JSON.stringify(user));
  }, admin);

  await page.route('**/api/book-sharing/admin/**', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/api/book-sharing/admin/', '');
    if (path === 'settings' && route.request().method() === 'GET') {
      return route.fulfill({ json: {
        enabled, valueWarningPercent, maximumGradeDistance,
        members: memberIds.includes(candidate.id) ? [candidate] : []
      } });
    }
    if (path === 'settings' && route.request().method() === 'PUT') {
      const body = route.request().postDataJSON();
      enabled = body.enabled;
      valueWarningPercent = body.valueWarningPercent;
      maximumGradeDistance = body.maximumGradeDistance;
      memberIds = body.memberIds;
      saved = true;
      return route.fulfill({ json: {
        enabled, valueWarningPercent, maximumGradeDistance,
        members: memberIds.includes(candidate.id) ? [candidate] : []
      } });
    }
    if (path.startsWith('members')) {
      expect(url.searchParams.get('q')).toBe('jordan');
      return route.fulfill({ json: [candidate] });
    }
    if (path.startsWith('matching-preview')) {
      const params = url.searchParams;
      const percent = Number(params.get('valueWarningPercent'));
      const gradeDistance = Number(params.get('maximumGradeDistance'));
      return route.fulfill({ json: [{
        firstTitle: 'Practical Algorithms', secondTitle: 'Design Patterns',
        firstGrade: 'GOOD', secondGrade: 'VERY_GOOD', firstValue: 20, secondValue: 18, difference: 2,
        valueWarning: 2 * 100 > 20 * percent,
        gradeWarning: 1 > gradeDistance
      }] });
    }
    return route.fulfill({ status: 404, json: { message: 'Not found' } });
  });

  await page.goto('/admin');
  await page.getByRole('link', { name: 'Manage Book Sharing pilot and matching rules' }).click();
  await expect(page.getByRole('heading', { name: 'Book Sharing settings' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Find an account' }).fill('jordan');
  await page.getByRole('button', { name: /Jordan Reader/ }).click();

  await page.getByRole('spinbutton', { name: /Warn when estimated used values differ by more than/ }).fill('5');
  await page.getByRole('spinbutton', { name: /Warn when condition grades differ by more than/ }).fill('0');
  await page.getByRole('button', { name: 'Update preview' }).click();
  await expect(page.getByText('Value warning')).toBeVisible();
  await expect(page.getByText('Condition warning')).toBeVisible();
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByRole('status')).toHaveText('Book Sharing settings saved.');
  expect(saved).toBe(true);
  expect({ enabled, valueWarningPercent, maximumGradeDistance, memberIds }).toEqual({
    enabled: true, valueWarningPercent: 5, maximumGradeDistance: 0, memberIds: ['member-1']
  });
});
