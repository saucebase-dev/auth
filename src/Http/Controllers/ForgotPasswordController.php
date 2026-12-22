<?php

namespace Modules\Auth\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Response;
use InertiaUI\Modal\Modal;

class ForgotPasswordController extends Controller
{
    /**
     * Display the password reset link request view.
     */
    public function create(): Response|Modal
    {
        return $this->pageOrModal('Auth::ForgotPassword', [
            'status' => session('status'),
            'email' => request()->email,
        ]);
    }

    /**
     * Handle an incoming password reset link request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        Password::sendResetLink(
            $request->only('email')
        );

        // Not `back()`: in the modal that is the page behind it, where the status is never shown.
        return redirect()->route('password.request')->with('status', trans('auth::passwords.sent'));
    }
}
