import { expect, test } from '@e2e/fixtures';
import { faker } from '@faker-js/faker';
import { ForgotPasswordPage } from '../../pages/ForgotPasswordPage';
import { LoginPage } from '../../pages/LoginPage';

test.describe.parallel('Forgot Password Basics', () => {
    let forgotPasswordPage: ForgotPasswordPage;

    test.beforeEach(async ({ page, laravel }) => {
        // Six requests a minute, counted per IP, which every worker shares —
        // and the count outlives the run. Rate limiter counters live in the
        // cache table under hashed keys, so the whole table goes.
        await laravel.query('DELETE FROM cache');

        forgotPasswordPage = new ForgotPasswordPage(page);
        await forgotPasswordPage.goto();
        await forgotPasswordPage.expectToBeVisible();
    });

    async function expectSuccessfulPasswordReset() {
        await expect(forgotPasswordPage.page.getByRole('alert')).toHaveRole(
            'alert',
        );
    }

    test('resets password with valid email and redirects to login', async () => {
        const email = faker.internet.exampleEmail();

        await forgotPasswordPage.resetPassword(email);

        await expectSuccessfulPasswordReset();
    });

    test('submits form on Enter key press', async () => {
        const email = faker.internet.exampleEmail();
        await forgotPasswordPage.emailInput.fill(email);

        await forgotPasswordPage.emailInput.press('Enter');

        await expectSuccessfulPasswordReset();
    });

    test('opened after a failed sign-in, starts without its error and confirms once sent', async ({
        page,
    }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await loginPage.login(faker.internet.exampleEmail(), 'wrong-password');
        await loginPage.expectEmailError();

        await loginPage.forgotPasswordLink.click();

        await forgotPasswordPage.expectToBeVisible();
        await expect(page.getByTestId('email-error')).toHaveCount(0);
        await expect(page.getByTestId('alert')).toHaveCount(0);

        await forgotPasswordPage.resetPassword(faker.internet.exampleEmail());

        await expect(page.getByTestId('alert')).toBeVisible();
        await expect(page.getByTestId('email-error')).toHaveCount(0);
    });
});
