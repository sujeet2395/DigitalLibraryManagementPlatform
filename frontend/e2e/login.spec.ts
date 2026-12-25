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

    const fromBookSharing = user.role === 'STUDENT';
    if (fromBookSharing) {
      await page.route('**/api/book-sharing/offers', (route) => route.fulfill({ json: [] }));
      await page.goto('/book-sharing');
      await page.getByRole('link', { name: 'Sign in', exact: true }).click();
    } else {
      await page.goto('/auth');
      await expect(page).toHaveURL(/\/login$/);
    }
    await page.getByRole('link', { name: 'Register', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await page.getByLabel('Full Name').fill(user.fullName);
    await page.getByLabel('Email Address').fill(user.email);
    await page.getByLabel('Password', { exact: true }).fill(user.password);
    await page.getByLabel('Your Role').selectOption(user.role);
    const createAccount = page.getByRole('button', { name: 'Create Account' });
    if (fromBookSharing) {
      await createAccount.click();
      await expect(page.getByText('Please accept the terms to create an account.')).toBeVisible();
    }
    await page.getByRole('checkbox', { name: 'I agree to' }).check();
    await createAccount.click();
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
    await expect(page.getByRole('status')).toHaveText('Your account is ready. Sign in to continue.');
    await expect(page.getByLabel('Email Address')).toHaveValue(user.email);

    await loginWithUser(page, user);
    if (fromBookSharing) {
      await expect(page).toHaveURL(/\/book-sharing$/);
      await expect(page.getByRole('heading', { name: 'Browse shared books' })).toBeVisible();
    } else {
      await expectLibraryCatalog(page);
    }
    await expectAuthenticatedAs(page, user);
  });
}

for (const user of provisionedUsers) {
  test(`${user.role} can log in as a provisioned user`, async ({ page }) => {
    await mockSuccessfulLogin(page, user);
    await page.goto('/auth');

    await loginWithUser(page, user);
    await expectLibraryCatalog(page);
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

  await page.goto('/login');

  await loginWithUser(page, { ...publicUsers[0], password: 'incorrect-password' });

  await expect(page.getByRole('alert')).toHaveText('Invalid credentials');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => localStorage.getItem('access_token'))).toBeNull();
});

test('signing out clears cached credentials and user details', async ({ page }) => {
  await page.addInitScript((user) => {
    localStorage.setItem('access_token', 'stale-local-token');
    localStorage.setItem('authenticated_user', JSON.stringify({
      userId: user.userId,
      fullName: user.fullName,
      email: user.email,
      role: user.role
    }));
    sessionStorage.setItem('access_token', 'stale-session-token');
    sessionStorage.setItem('authenticated_user', JSON.stringify({
      userId: user.userId,
      fullName: user.fullName,
      email: user.email,
      role: user.role
    }));
  }, publicUsers[0]);

  await page.goto('/library');
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();

  const remainingCredentials = await page.evaluate(() => ({
    localToken: localStorage.getItem('access_token'),
    localUser: localStorage.getItem('authenticated_user'),
    sessionToken: sessionStorage.getItem('access_token'),
    sessionUser: sessionStorage.getItem('authenticated_user')
  }));
  expect(remainingCredentials).toEqual({
    localToken: null,
    localUser: null,
    sessionToken: null,
    sessionUser: null
  });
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
  await page.getByLabel('Email Address').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
}

async function expectLibraryCatalog(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/library$/);
  await expect(page.getByRole('heading', { name: 'Find your next book' })).toBeVisible();
}

async function expectAuthenticatedAs(page: Page, user: TestUser): Promise<void> {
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
