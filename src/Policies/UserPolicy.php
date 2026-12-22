<?php

namespace Modules\Auth\Policies;

use App\Models\User;

/**
 * What staff who manage users may do to an account: they manage customers only. `admin`
 * passes every check through core's `Gate::before`, so these rules only ever bind
 * non-admins: other staff and admins are out of their reach.
 */
class UserPolicy
{
    public function update(User $user, User $target): bool
    {
        return $user->is($target) || $this->isCustomer($target);
    }

    public function delete(User $user, User $target): bool
    {
        return $this->isCustomer($target);
    }

    /** Signing in as someone is its own permission, and never as staff. */
    public function impersonate(User $user, User $target): bool
    {
        return $user->can('impersonate users') && $this->isCustomer($target);
    }

    /**
     * Staff are whoever may open the admin panel. Asked through the gate, as the panel does,
     * so it covers access from a role, from a direct permission, and an admin's.
     */
    private function isCustomer(User $target): bool
    {
        return $target->cannot('access admin panel');
    }
}
