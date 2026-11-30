import { expect, test } from '@e2e/fixtures';
import { expectAuthenticated } from '@e2e/helpers/auth';

test.describe.parallel('Sidebar layout', () => {
    // The sidebar header is a `sidebar-brand` slot: core's own AppBrand fills it until a
    // module claims it, and tenancy puts the workspace switcher there. Which one shows
    // depends on what is installed alongside this module, so what is assertable here is
    // that the slot is filled at all.
    test('renders a brand in the sidebar header', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');
        await expectAuthenticated(page);

        // Not `not.toBeEmpty()`: that asserts text, and a brand may be artwork only.
        await expect(
            page.getByTestId('sidebar-header').locator(':scope > *').first(),
        ).toBeVisible();
    });

    // An app with no main or bottom links (a template's) must not keep their padded,
    // empty groups: they push the next block down for nothing.
    test('renders no empty menu groups', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');
        await expectAuthenticated(page);

        await expect(
            page.locator(
                '[data-sidebar="content"] [data-slot="sidebar-menu"]:empty',
            ),
        ).toHaveCount(0);
    });

    // Resizing is a page's choice (AppLayout's `resizable`, which the chat turns on); the
    // dashboard keeps the default width. Dragging, the keys and the limits are covered by
    // core's Layout/AppLayout stories.
    test('the dashboard sidebar has no resize handle', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');
        await expectAuthenticated(page);
        // A template may send the dashboard to a page of its own (the chat template: to the
        // chat, whose sidebar resizes): that page is the template's to test. Tenancy's path
        // mode keeps it a dashboard, under the workspace (`/w/<slug>/dashboard`).
        test.skip(
            !new URL(page.url()).pathname.endsWith('/dashboard'),
            'the dashboard is replaced by a template page',
        );

        await expect(page.getByTestId('sidebar-resize')).toHaveCount(0);
    });

    test('theme selector submenu opens', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');

        await page.getByTestId('user-menu-trigger').click();
        await page.getByTestId('theme-selector-trigger').click();

        await expect(
            page.locator('[data-slot="dropdown-menu-sub-content"]'),
        ).toBeVisible();
    });
});

test.describe('Theme persistence', () => {
    test('dark theme persists across navigation via cookie', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');
        await expectAuthenticated(page);

        // Select dark via the UI — this writes localStorage + cookie
        await page.getByTestId('user-menu-trigger').click();
        await page.getByTestId('theme-selector-trigger').click();
        await page.getByTestId('color-mode-dark').click();

        await expect(page.locator('html')).toHaveClass(/dark/);

        // Navigate to another page and back — server should render class="dark" from cookie
        await page.goto(page.url());

        await expect(page.locator('html')).toHaveClass(/dark/);
    });

    test('light theme does not add dark class after navigation', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');
        await expectAuthenticated(page);

        // Select light via the UI
        await page.getByTestId('user-menu-trigger').click();
        await page.getByTestId('theme-selector-trigger').click();
        await page.getByTestId('color-mode-light').click();

        await expect(page.locator('html')).not.toHaveClass(/dark/);

        await page.goto(page.url());

        await expect(page.locator('html')).not.toHaveClass(/dark/);
    });

    test('system preference dark mode applied before hydration', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await loginAs(credentials.user);
        await page.goto('/dashboard');

        await expect(page.locator('html')).toHaveClass(/dark/);
    });

    test('dark mode toggle writes to appearance localStorage key, not vueuse-dark', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');

        await page.getByTestId('user-menu-trigger').click();
        await page.getByTestId('theme-selector-trigger').click();
        await page.getByTestId('color-mode-dark').click();
        await page.waitForFunction(
            () => localStorage.getItem('appearance') === 'dark',
        );

        const stored = await page.evaluate(() =>
            localStorage.getItem('appearance'),
        );
        expect(stored).toBe('dark');

        const wrongKey = await page.evaluate(() =>
            localStorage.getItem('vueuse-dark'),
        );
        expect(wrongKey).toBeNull();
    });

    test('dark mode toggle writes appearance cookie for server-side persistence', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');

        await page.getByTestId('user-menu-trigger').click();
        await page.getByTestId('theme-selector-trigger').click();
        await page.getByTestId('color-mode-dark').click();
        await page.waitForFunction(() =>
            document.cookie.includes('appearance=dark'),
        );

        const cookies = await page.context().cookies();
        const appearanceCookie = cookies.find((c) => c.name === 'appearance');
        expect(appearanceCookie?.value).toBe('dark');
    });
});
