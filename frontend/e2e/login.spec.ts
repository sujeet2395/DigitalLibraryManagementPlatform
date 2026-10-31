import { expect, test, type Page } from '@playwright/test';

type UserRole =
  | 'STUDENT'
  | 'RESEARCHER'
  | 'EDUCATOR'
  | 'COURSE_CREATOR'
  | 'TUTOR'
  | 'INSTITUTION'
  | 'SELLER'
  | 'ADMIN'
  | 'MODERATOR';

interface TestUser {
  userId: string;
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  accessToken: string;
}

const publicUsers: TestUser[] = [
  {
    userId: '87b34c06-c281-4866-956c-2cd1e4fbf923',
    fullName: 'Aarav Student',
    email: 'student.demo2@digitallibrary.org',
    password: 'Demo@12345',
    role: 'STUDENT',
    accessToken: 'student-test-token'
  },
  {
    userId: 'e66e44aa-1a52-4d1d-8d2b-e55a9ebd3379',
    fullName: 'Riya Researcher',
    email: 'researcher.demo@digitallibrary.org',
    password: 'Demo@12345',
    role: 'RESEARCHER',
    accessToken: 'researcher-test-token'
  },
  {
    userId: '819fa1c3-ad7e-4bd6-810d-c0ca3a478168',
    fullName: 'Meera Educator',
    email: 'educator.demo@digitallibrary.org',
    password: 'Demo@12345',
    role: 'EDUCATOR',
    accessToken: 'educator-test-token'
  },
  {
    userId: 'e44dd140-62f1-409a-ae70-26403a758872',
    fullName: 'Kabir Course Creator',
    email: 'coursecreator.demo@digitallibrary.org',
    password: 'Demo@12345',
    role: 'COURSE_CREATOR',
    accessToken: 'course-creator-test-token'
  },
  {
    userId: '0ea97e64-ceb4-45c0-903d-b4e66d1a3117',
    fullName: 'Nisha Tutor',
    email: 'tutor.demo@digitallibrary.org',
    password: 'Demo@12345',
    role: 'TUTOR',
    accessToken: 'tutor-test-token'
  },
  {
    userId: 'f6f55a92-130e-412f-a27c-7c853cd7b71d',
    fullName: 'Edu Institute',
    email: 'institution.demo@digitallibrary.org',
    password: 'Demo@12345',
    role: 'INSTITUTION',
    accessToken: 'institution-test-token'
  },
  {
    userId: '87cbf60b-3978-4c71-b4ab-99f912e3d905',
    fullName: 'Sana Seller',
    email: 'seller.demo@digitallibrary.org',
    password: 'Demo@12345',
    role: 'SELLER',
    accessToken: 'seller-test-token'
  }
];

const provisionedUsers: TestUser[] = [
  {
    userId: '0426ad87-ba04-4e6b-9008-2139ac048927',
    fullName: 'admin',
    email: 'admin@digitallibrary.org',
    password: 'Demo@12345',
    role: 'ADMIN',
    accessToken: 'admin-test-token'
  },
  {
    userId: '04804646-66ef-4a8a-8107-3c3476298e04',
    fullName: 'Forum Moderator',
    email: 'moderator.demo@digitallibrary.org',
    password: 'Demo@12345',
    role: 'MODERATOR',
    accessToken: 'moderator-test-token'
  }
];

test.beforeEach(async ({ page }) => {
  await page.route('**/api/memberships', (route) => route.fulfill({ json: [] }));
  await page.route('**/api/library/books', (route) => route.fulfill({ json: [] }));
});

for (const user of publicUsers) {
  test(`${user.role} can register and log in`, async ({ page }) => {
    await mockSuccessfulLogin(page, user);
    await page.route('**/api/auth/register', async (route) => {
      expect(route.request().postDataJSON()).toEqual({
        fullName: user.fullName,
        email: user.email,
        password: user.password,
        role: user.role,
        membershipPlanId: null
      });
      await route.fulfill({
        status: 201,
        json: {
          status: 'SUCCESS',
          message: 'User registered',
          data: { userId: user.userId, email: user.email, role: user.role }
        }
      });
    });

    await page.goto('/auth');

    const registrationPanel = page.locator('article').filter({
      has: page.getByRole('heading', { name: 'Register User' })
    });
    await registrationPanel.getByPlaceholder('Full name').fill(user.fullName);
    await registrationPanel.getByPlaceholder('Email').fill(user.email);
    await registrationPanel.getByPlaceholder('Password').fill(user.password);
    await registrationPanel.locator('select').first().selectOption(user.role);
    await registrationPanel.getByRole('button', { name: 'Register' }).click();
    await expect(registrationPanel.locator('p.small')).toContainText('User registered');

    await loginWithUser(page, user);
    await expectAuthenticatedAs(page, user);
  });
}

for (const user of provisionedUsers) {
  test(`${user.role} can log in as a provisioned user`, async ({ page }) => {
    await mockSuccessfulLogin(page, user);
    await page.goto('/auth');

    await loginWithUser(page, user);
    await expectAuthenticatedAs(page, user);
  });
}

test('shows an error when credentials are rejected', async ({ page }) => {
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Invalid credentials' })
    })
  );

  await page.goto('/auth');

  const loginPanel = page.locator('article').filter({
    has: page.getByRole('heading', { name: 'Login' })
  });
  await loginPanel.getByPlaceholder('Email').fill(publicUsers[0].email);
  await loginPanel.getByPlaceholder('Password').fill('incorrect-password');
  await loginPanel.getByRole('button', { name: 'Login' }).click();

  await expect(page.getByText('Invalid credentials')).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);
});

async function mockSuccessfulLogin(page: Page, user: TestUser): Promise<void> {
  await page.route('**/api/auth/login', async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      email: user.email,
      password: user.password
    });
    await route.fulfill({
      json: {
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        accessToken: user.accessToken
      }
    });
  });
}

async function loginWithUser(page: Page, user: TestUser): Promise<void> {
  const loginPanel = page.locator('article').filter({
    has: page.getByRole('heading', { name: 'Login' })
  });
  await loginPanel.getByPlaceholder('Email').fill(user.email);
  await loginPanel.getByPlaceholder('Password').fill(user.password);
  await loginPanel.getByRole('button', { name: 'Login' }).click();
}

async function expectAuthenticatedAs(page: Page, user: TestUser): Promise<void> {
  await expect(page).toHaveURL(/\/library$/);
  await expect(page.getByRole('heading', { name: 'Library Catalog' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('access_token')))
    .toBe(user.accessToken);
  await expect.poll(() =>
    page.evaluate(() => JSON.parse(localStorage.getItem('authenticated_user') ?? 'null'))
  ).toMatchObject({
    userId: user.userId,
    fullName: user.fullName,
    email: user.email,
    role: user.role
  });
}
