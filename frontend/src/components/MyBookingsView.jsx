import React from 'react';
import { Calendar, Lock, MapPin, Ticket } from 'lucide-react';

export default function MyBookingsView({
  bookings,
  isAuthenticated,
  loading = false,
  cancellingId = null,
  onSignIn,
  onCancelBooking,
  onBrowseEvents,
}) {
  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border border-[#222533] bg-[#12141e] p-12 text-center">
        <Lock className="mx-auto h-8 w-8 text-[#c8a656]" />
        <h3 className="mt-3 font-serif text-xl font-semibold text-white">
          Sign in to view your bookings
        </h3>
        <p className="mt-1 text-sm text-slate-400">
          Your confirmed ticket passes and seat reservations are tied to your account.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={onSignIn}
            className="rounded-lg bg-[#c8a656] px-5 py-2.5 text-xs font-semibold text-[#090a0f] hover:bg-[#dcbe73]"
          >
            Sign In / Register
          </button>
          <button
            type="button"
            onClick={onBrowseEvents}
            className="rounded-lg border border-[#252838] px-5 py-2.5 text-xs font-medium text-slate-200 hover:bg-[#171a26]"
          >
            Browse Events
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-[#222533] bg-[#12141e] p-12 text-center text-sm text-slate-400">
        Loading your bookings...
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-xl border border-[#222533] bg-[#12141e] p-12 text-center">
        <Ticket className="mx-auto h-8 w-8 text-[#c8a656]" />
        <h3 className="mt-3 font-serif text-xl font-semibold text-white">No bookings yet</h3>
        <p className="mt-1 text-sm text-slate-400">
          Select seats on any upcoming screening or event to reserve your pass.
        </p>
        <button
          type="button"
          onClick={onBrowseEvents}
          className="mt-5 rounded-lg bg-[#c8a656] px-5 py-2.5 text-xs font-semibold text-[#090a0f] hover:bg-[#dcbe73]"
        >
          Browse Events
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const isCancelled = booking.status === 'cancelled';
        const isCancelling = cancellingId === booking.id;
        const eventPassed =
          booking.event?.date_time && new Date(booking.event.date_time).getTime() <= Date.now();
        const canCancel = !isCancelled && !eventPassed;

        return (
          <div
            key={booking.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-[#222533] bg-[#12141e] p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4">
              {booking.event?.image && (
                <img
                  src={booking.event.image}
                  alt={booking.event.name}
                  className="hidden h-20 w-28 rounded-lg object-cover sm:block"
                />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-slate-400">{booking.reference}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                      isCancelled
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {booking.status}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      booking.paymentStatus === 'paid'
                        ? 'bg-[#c8a656]/15 text-[#e5c97b]'
                        : 'bg-sky-500/15 text-sky-300'
                    }`}
                  >
                    {booking.paymentStatus === 'paid'
                      ? `Paid (${String(booking.paymentMethod || '').replace('_', ' ').toUpperCase()})${
                          booking.paymentReference ? ` • ${booking.paymentReference}` : ''
                        }`
                      : 'Pay on Event (At Venue)'}
                  </span>
                  {isCancelled && booking.refundStatus && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        booking.refundMethod === 'velvet_money'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : booking.refundMethod === 'bank_account'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-slate-700/40 text-slate-300'
                      }`}
                    >
                      {booking.refundMethod === 'velvet_money'
                        ? `VelvetMoney Credited ₹${Number(booking.refundAmount).toFixed(2)} • ${booking.refundReference}`
                        : booking.refundMethod === 'bank_account'
                        ? `Bank Refund Initiated ₹${Number(booking.refundAmount).toFixed(2)}${
                            booking.refundAccountLast4 ? ` (A/C ••••${booking.refundAccountLast4})` : ''
                          } • ${booking.refundReference}`
                        : 'No Charge • Pay on Event'}
                    </span>
                  )}
                </div>

                <h3 className="mt-1 font-serif text-xl font-semibold text-white">
                  {booking.event?.name || 'Event'}
                </h3>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                  {booking.event?.venue && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#c8a656]" />
                      {booking.event.venue}
                    </span>
                  )}
                  {booking.event?.display_date && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#c8a656]" />
                      {booking.event.display_date}
                    </span>
                  )}
                  <span>
                    Seats: <strong className="text-slate-200">{booking.seats.join(', ')}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#222533] pt-3 sm:border-t-0 sm:pt-0">
              <div className="text-right">
                <p className="text-[11px] text-slate-400">
                  {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                </p>
                <p className="text-lg font-semibold text-white">
                  ₹{Number(booking.totalPrice).toFixed(2)}
                </p>
              </div>

              {canCancel && (
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => onCancelBooking(booking)}
                  className="rounded-lg border border-rose-500/35 px-3.5 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/15 disabled:opacity-50"
                >
                  {isCancelling ? 'Cancelling...' : 'Cancel'}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
