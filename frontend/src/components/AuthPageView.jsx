import React from 'react';
import { ArrowLeft, Shield, Ticket, User } from 'lucide-react';

export default function AuthPageView({
  authMode,
  setAuthMode,
  authEmail,
  setAuthEmail,
  authPassword,
  setAuthPassword,
  authRole,
  setAuthRole,
  authError,
  setAuthError,
  authLoading,
  onSubmit,
  onBack,
}) {
  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#c8a656] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Events
      </button>

      <div className="rounded-2xl border border-[#252838] bg-[#12141e] p-7 shadow-2xl">
        <div className="flex items-center gap-2.5 text-[#c8a656]">
          <Ticket className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em]">Velvet &amp; Reel</span>
        </div>

        <h1 className="mt-2 font-serif text-3xl font-semibold text-white">
          {authMode === 'login' ? 'Welcome Back' : 'Create Your Account'}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          {authMode === 'login'
            ? 'Sign in to book seats, manage VelvetMoney, and view your passes.'
            : 'Register as a Customer to book events or Admin to manage screenings.'}
        </p>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-[#252838] bg-[#090a0f] p-1">
          <button
            type="button"
            onClick={() => {
              setAuthError('');
              setAuthMode('login');
            }}
            className={`rounded-md py-2 text-xs font-medium transition ${
              authMode === 'login'
                ? 'bg-[#c8a656] font-semibold text-[#090a0f]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthError('');
              setAuthMode('register');
            }}
            className={`rounded-md py-2 text-xs font-medium transition ${
              authMode === 'register'
                ? 'bg-[#c8a656] font-semibold text-[#090a0f]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {authError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {authError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300">Email Address</label>
            <input
              type="email"
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2.5 text-sm text-white outline-none focus:border-[#c8a656]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="mt-1.5 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2.5 text-sm text-white outline-none focus:border-[#c8a656]"
            />
          </div>

          {authMode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-slate-300">Account Role</label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAuthRole('user')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-medium transition ${
                    authRole === 'user'
                      ? 'border-[#c8a656] bg-[#c8a656]/15 text-[#f1d58c]'
                      : 'border-[#252838] bg-[#090a0f] text-slate-400 hover:text-white'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => setAuthRole('admin')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-medium transition ${
                    authRole === 'admin'
                      ? 'border-[#c8a656] bg-[#c8a656]/15 text-[#f1d58c]'
                      : 'border-[#252838] bg-[#090a0f] text-slate-400 hover:text-white'
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full rounded-lg bg-[#c8a656] py-2.5 text-xs font-semibold text-[#090a0f] transition hover:bg-[#dcbe73] disabled:opacity-50"
          >
            {authLoading
              ? 'Please wait...'
              : authMode === 'login'
              ? 'Login to Velvet & Reel'
              : 'Create Account'}
          </button>
        </form>
      </div>
    </main>
  );
}
