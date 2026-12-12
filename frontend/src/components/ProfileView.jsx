import React from 'react';
import { Calendar, LogOut, Shield, Ticket, User, Wallet } from 'lucide-react';

export default function ProfileView({
  user,
  bookings,
  onGoToLogin,
  onLogout,
  onGoToBookings,
  onGoToEvents,
}) {
  if (!user) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <div className="rounded-2xl border border-[#222533] bg-[#12141e] p-10 text-center">
          <User className="mx-auto h-9 w-9 text-[#c8a656]" />
          <h1 className="mt-3 font-serif text-2xl font-semibold text-white">
            Sign in to view your Profile
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Access your VelvetMoney wallet balance, account role, and refund activity.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={onGoToLogin}
              className="rounded-lg bg-[#c8a656] px-5 py-2.5 text-xs font-semibold text-[#090a0f] hover:bg-[#dcbe73]"
            >
              Login / Register
            </button>
            <button
              type="button"
              onClick={onGoToEvents}
              className="rounded-lg border border-[#252838] px-5 py-2.5 text-xs font-medium text-slate-200 hover:bg-[#171a26]"
            >
              Browse Events
            </button>
          </div>
        </div>
      </main>
    );
  }

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;
  const refundHistory = bookings.filter((b) => b.status === 'cancelled' && b.refundAmount > 0);
  const memberDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '2026';

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
      {/* Profile Header Card */}
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-[#222533] bg-[#12141e] p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#c8a656]/50 bg-[#c8a656]/15 font-serif text-2xl font-bold uppercase text-[#e5c97b]">
            {user.email?.[0] || 'V'}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-serif text-2xl font-semibold text-white">{user.email}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1b1e2b] px-2.5 py-0.5 text-[11px] font-medium uppercase text-[#c8a656]">
                <Shield className="h-3 w-3" />
                {user.role}
              </span>
            </div>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-[#c8a656]" />
              Member since {memberDate}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </section>

      {/* VelvetMoney Wallet + Booking Stats */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/30 bg-[#12141e] p-5 md:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-300">
              <Wallet className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                VelvetMoney Wallet
              </span>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] text-emerald-300">
              Instant Credit
            </span>
          </div>
          <p className="mt-3 font-serif text-4xl font-bold text-white">
            ₹{Number(user.velvet_money_balance || 0).toFixed(2)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            Use your VelvetMoney balance directly at checkout or receive instant refunds when
            cancelling paid tickets.
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#222533] bg-[#12141e] p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#c8a656]">
              Ticket Summary
            </p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Confirmed Passes</span>
                <span className="font-semibold text-white">{confirmedCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cancelled Passes</span>
                <span className="font-semibold text-slate-300">{cancelledCount}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToBookings}
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#c8a656] px-4 py-2 text-xs font-semibold text-[#090a0f] hover:bg-[#dcbe73]"
          >
            <Ticket className="h-3.5 w-3.5" />
            View My Bookings
          </button>
        </div>
      </div>

      {/* Refund Activity */}
      <section className="rounded-2xl border border-[#222533] bg-[#12141e] p-6">
        <h2 className="font-serif text-xl font-semibold text-white">Refund &amp; Wallet Activity</h2>
        {refundHistory.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            No refunds yet. When you cancel a paid booking, you can choose an instant credit to
            VelvetMoney or a Bank Account transfer.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#222533]">
            {refundHistory.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
              >
                <div>
                  <p className="font-medium text-white">
                    {item.event?.name || 'Event'} ({item.reference})
                  </p>
                  <p className="mt-0.5 text-slate-400">
                    {item.refundMethod === 'velvet_money'
                      ? `Credited to VelvetMoney • ${item.refundReference}`
                      : `Initiated to Bank Account (••••${item.refundAccountLast4 || 'XXXX'}) • ${item.refundReference}`}
                  </p>
                </div>
                <span
                  className={`font-semibold ${
                    item.refundMethod === 'velvet_money' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  +₹{Number(item.refundAmount).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
