<?php

namespace Modules\Auth\Listeners;

use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Modules\Auth\Notifications\WelcomeNotification;

class SendWelcomeNotification
{
    /**
     * Handle the event.
     */
    public function handle(Registered $event): void
    {
        /** @var User $user */
        $user = $event->user;

        // Sign-ups run in a transaction (SocialiteService): queued sooner, a worker could
        // run before the user row commits, or mail an account that was rolled back.
        $user->notify((new WelcomeNotification)->afterCommit());
    }
}
