import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, Wallet, X } from 'lucide-react';

export default function CancelRefundModal({ booking, onClose, onConfirm }) {
  const isPaid = booking.paymentStatus === 'paid';
  const [refundMethod, setRefundMethod] = useState('velvet_money');
  const [accountHolder, setAccountHolder] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = isPaid
        ? {
            refundMethod,
            bankDetails:
              refundMethod === 'bank_account'
                ? { accountHolder, accountNumber, ifsc }
                : {},
          }
        : { refundMethod: 'velvet_money' };

      await onConfirm(booking.id, payload);
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.97, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.97, y: 10 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#252838] bg-[#12141e] p-6 text-[#f5f3ee] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#222533] pb-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-rose-300">
              Cancel Reservation • {booking.reference}
            </p>
            <h3 className="mt-1 font-serif text-xl font-semibold text-white">
              {booking.event?.name || 'Event Booking'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Seats: {booking.seats.join(', ')} • Total: ₹{Number(booking.totalPrice).toFixed(2)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isPaid ? (
            <>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
                Choose Refund Destination (₹{Number(booking.totalPrice).toFixed(2)})
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setRefundMethod('velvet_money');
                    setError('');
                  }}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    refundMethod === 'velvet_money'
                      ? 'border-[#c8a656] bg-[#c8a656]/15'
                      : 'border-[#252838] bg-[#0d0f17] hover:border-[#c8a656]/40'
                  }`}
                >
                  <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a656]" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">VelvetMoney Wallet</span>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        Instant Credit
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Get ₹{Number(booking.totalPrice).toFixed(2)} instantly in VelvetMoney to book
                      any future screening.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRefundMethod('bank_account');
                    setError('');
                  }}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    refundMethod === 'bank_account'
                      ? 'border-[#c8a656] bg-[#c8a656]/15'
                      : 'border-[#252838] bg-[#0d0f17] hover:border-[#c8a656]/40'
                  }`}
                >
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a656]" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">Bank Account Transfer</span>
                      <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                        3–5 Business Days
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Refund ₹{Number(booking.totalPrice).toFixed(2)} directly to your bank account
                      via IMPS/NEFT.
                    </p>
                  </div>
                </button>
              </div>

              {refundMethod === 'bank_account' && (
                <div className="space-y-3 rounded-xl border border-[#222533] bg-[#0d0f17] p-4">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-300">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      required
                      value={accountHolder}
                      onChange={(e) => setAccountHolder(e.target.value)}
                      placeholder="e.g., Riya Sharma"
                      className="mt-1 w-full rounded-lg border border-[#252838] bg-[#12141e] px-3 py-2 text-xs text-white outline-none focus:border-[#c8a656]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-300">
                        Account Number
                      </label>
                      <input
                        type="text"
                        required
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="9–18 digits"
                        className="mt-1 w-full rounded-lg border border-[#252838] bg-[#12141e] px-3 py-2 text-xs text-white outline-none focus:border-[#c8a656]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-300">
                        IFSC Code
                      </label>
                      <input
                        type="text"
                        required
                        value={ifsc}
                        onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                        placeholder="HDFC0001234"
                        className="mt-1 w-full rounded-lg border border-[#252838] bg-[#12141e] px-3 py-2 font-mono text-xs uppercase text-white outline-none focus:border-[#c8a656]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-[#c8a656]/25 bg-[#c8a656]/10 p-4 text-xs leading-relaxed text-[#e5c97b]">
              This booking uses <strong>Pay on Event</strong>. No online payment was charged, so
              cancelling will immediately release your reserved seats with no refund needed.
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#252838] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-[#171a26]"
            >
              Keep Booking
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              {submitting
                ? 'Cancelling...'
                : !isPaid
                ? 'Confirm Cancellation'
                : refundMethod === 'velvet_money'
                ? 'Cancel & Credit VelvetMoney'
                : 'Cancel & Refund to Bank'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
