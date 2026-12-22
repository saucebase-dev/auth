import { router } from '@inertiajs/react';
import { confirm } from '@saucebase/react/hooks/useDialog';
import { trans } from '@saucebase/react/i18n';
import { registerGlobalComponent } from '@saucebase/react/lib/globalComponents';
import { registerAction, registerIcon } from '@saucebase/react/lib/navigation';
import { LogOut } from 'lucide-react';
import IconLogOut from '~icons/lucide/log-out';
import IconSettings from '~icons/lucide/settings';
import IconShieldCheck from '~icons/lucide/shield-check';
import IconUserCircle from '~icons/lucide/user-circle';
import ImpersonationAlert from './components/ImpersonationAlert';

export function setup() {
    registerIcon('logout', IconLogOut);
    registerIcon('settings', IconSettings);
    registerIcon('profile', IconUserCircle);
    registerIcon('security', IconShieldCheck);
    registerAuthActions();
    // Core's corner slot: it stacks with what other modules float there.
    registerGlobalComponent('app::corner.bottom-right', ImpersonationAlert);
}

function registerAuthActions() {
    registerAction('logout', async (event: MouseEvent) => {
        event.preventDefault();

        const confirmed = await confirm({
            title: trans('Log out'),
            description: trans(
                'Are you sure you want to log out? You will need to sign in again.',
            ),
            confirmLabel: trans('Log out'),
            cancelLabel: trans('Cancel'),
            variant: 'destructive',
            icon: LogOut,
            align: 'left',
        });

        if (confirmed) {
            router.post(route('logout'));
        }
    });
}
