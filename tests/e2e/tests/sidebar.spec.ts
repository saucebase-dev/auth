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

    // Dragged wider, the sidebar keeps its width across a reload; a double click resets it.
    test('resizes by dragging its edge', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');
        await expectAuthenticated(page);

        const sidebar = page
            .locator('[data-slot="sidebar"] [data-sidebar="sidebar"]')
            .first();
        const handle = page.getByTestId('sidebar-resize');
        const before = (await sidebar.boundingBox())!.width;
        const box = (await handle.boundingBox())!;

        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(
            box.x + box.width / 2 + 80,
            box.y + box.height / 2,
            { steps: 5 },
        );
        await page.mouse.up();

        await expect
            .poll(async () => (await sidebar.boundingBox())!.width)
            .toBeCloseTo(before + 80, -1);

        await page.reload();
        await expect
            .poll(async () => (await sidebar.boundingBox())!.width)
            .toBeCloseTo(before + 80, -1);

        await handle.dblclick();
        await expect
            .poll(async () => (await sidebar.boundingBox())!.width)
            .toBeCloseTo(before, -1);
    });

    // Only the primary button drags: a right-click opens a context menu that can swallow pointerup.
    test('ignores a right-button drag on its edge', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');
        await expectAuthenticated(page);

        const sidebar = page
            .locator('[data-slot="sidebar"] [data-sidebar="sidebar"]')
            .first();
        const before = (await sidebar.boundingBox())!.width;
        const box = (await page.getByTestId('sidebar-resize').boundingBox())!;

        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down({ button: 'right' });
        await page.mouse.move(
            box.x + box.width / 2 + 80,
            box.y + box.height / 2,
            { steps: 5 },
        );
        await page.mouse.up({ button: 'right' });

        expect((await sidebar.boundingBox())!.width).toBeCloseTo(before, -1);
    });

    // A width stored by an older build, or edited by hand, still lands in range.
    test('keeps a stored width within its limits', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);

        await page.addInitScript(() =>
            localStorage.setItem('sidebar:width', '9999'),
        );
        await page.goto('/dashboard');
        await expectAuthenticated(page);
        // The width the layout sets; the sidebar's own box differs a little between stacks.
        await expect
            .poll(() =>
                page
                    .locator('[data-slot="sidebar-wrapper"]')
                    .evaluate((el) =>
                        getComputedStyle(el)
                            .getPropertyValue('--sidebar-width')
                            .trim(),
                    ),
            )
            .toBe('448px');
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
