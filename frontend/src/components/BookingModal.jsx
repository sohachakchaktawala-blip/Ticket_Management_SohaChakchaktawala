import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CreditCard, Landmark, Smartphone, Wallet, X } from 'lucide-react';

const ROWS = ['A', 'B', 'C', 'D'];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function BookingModal({
  event,
  isAuthenticated,
  velvetMoneyBalance = 0,
  onRequireAuth,
  onClose,
  onConfirm,
}) {
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [quickTickets, setQuickTickets] = useState(1);
  const [paymentMode, setPaymentMode] = useState('pay_at_venue'); // 'pay_at_venue' | 'gateway' | 'velvet_money'
  const [gatewayChannel, setGatewayChannel] = useState('upi'); // 'upi' | 'card'
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const occupiedSet = useMemo(
    () => new Set(event.occupied_seats || []),
    [event.occupied_seats]
  );

  const mapAvailableCount = useMemo(() => {
    let available = 0;
    ROWS.forEach((row) => {
      COLS.forEach((col) => {
        if (!occupiedSet.has(`${row}${col}`)) available += 1;
      });
    });
    return available;
  }, [occupiedSet]);

  const useQuantityFallback = mapAvailableCount === 0 && event.seats_available > 0;
  const maxSelectable = Math.min(6, event.seats_available);

  const toggleSeat = (seatId) => {
    if (occupiedSet.has(seatId)) return;
    setError('');
    setSelectedSeats((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((id) => id !== seatId);
      }
      if (prev.length >= maxSelectable) return prev;
      return [...prev, seatId];
    });
  };

  const ticketCount = useQuantityFallback ? quickTickets : selectedSeats.length;
  const subtotal = useMemo(
    () => ticketCount * event.ticket_price,
    [ticketCount, event.ticket_price]
  );
  const insufficientVelvetMoney =
    paymentMode === 'velvet_money' && Number(velvetMoneyBalance) < subtotal;

  const handleConfirm = async () => {
    if (ticketCount === 0 || submitting || insufficientVelvetMoney) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    const paymentMethod =
      paymentMode === 'pay_at_venue'
        ? 'pay_at_venue'
        : paymentMode === 'velvet_money'
        ? 'velvet_money'
        : gatewayChannel;
    const paymentDetails =
      paymentMethod === 'upi'
        ? { upiId }
        : paymentMethod === 'card'
        ? { cardNumber, expiry: cardExpiry, cvv: cardCvv }
        : {};

    setError('');
    setSubmitting(true);
    try {
      await onConfirm({
        event,
        seats: useQuantityFallback ? undefined : selectedSeats,
        tickets: useQuantityFallback ? quickTickets : undefined,
        paymentMethod,
        paymentDetails,
      });
    } catch (err) {
      setError(err.message || 'Booking failed. Please try again.');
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
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#252838] bg-[#12141e] p-6 text-[#f5f3ee] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#222533] pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#c8a656]">
              {event.format} • {event.venue}
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-white">{event.name}</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {event.display_date} • ₹{event.ticket_price} per seat
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Curved Auditorium Screen */}
        <div className="mt-5">
          <div className="mx-auto h-2 w-4/5 rounded-t-full bg-gradient-to-r from-transparent via-[#c8a656]/70 to-transparent" />
          <p className="mt-1.5 text-center text-[10px] font-medium uppercase tracking-[0.25em] text-slate-500">
            Screen / Stage
          </p>
        </div>

        {/* Interactive Seat Map or Overflow Quantity Selector */}
        {useQuantityFallback ? (
          <div className="mt-5 rounded-xl border border-[#252838] bg-[#0d0f17] p-4">
            <p className="text-xs font-medium text-slate-300">
              General Admission / Overflow Seating ({event.seats_available} remaining)
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-slate-400">Number of tickets (1–{maxSelectable})</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuickTickets((q) => Math.max(1, q - 1))}
                  className="h-8 w-8 rounded-md border border-[#2b2f40] bg-[#171a26] text-sm font-semibold text-white"
                >
                  -
                </button>
                <span className="w-8 text-center font-mono text-sm font-semibold text-[#c8a656]">
                  {quickTickets}
                </span>
                <button
                  type="button"
                  onClick={() => setQuickTickets((q) => Math.min(maxSelectable, q + 1))}
                  className="h-8 w-8 rounded-md border border-[#2b2f40] bg-[#171a26] text-sm font-semibold text-white"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {ROWS.map((row) => (
              <div key={row} className="flex items-center justify-center gap-2">
                <span className="w-4 font-mono text-xs text-slate-500">{row}</span>
                <div className="flex gap-1.5 sm:gap-2">
                  {COLS.map((col) => {
                    const id = `${row}${col}`;
                    const isOccupied = occupiedSet.has(id);
                    const isSelected = selectedSeats.includes(id);

                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={isOccupied}
                        onClick={() => toggleSeat(id)}
                        title={`Seat ${id}`}
                        className={`flex h-8 w-8 items-center justify-center rounded-md text-[11px] font-medium transition ${
                          isOccupied
                            ? 'cursor-not-allowed bg-[#1b1d29] text-slate-600'
                            : isSelected
                            ? 'bg-[#c8a656] font-semibold text-[#090a0f]'
                            : 'border border-[#2b2f40] bg-[#171a26] text-slate-300 hover:border-[#c8a656]/60'
                        }`}
                      >
                        {isSelected ? <Check className="h-3.5 w-3.5" /> : col}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Seat Legend */}
        <div className="mt-4 flex justify-center gap-6 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#2b2f40] bg-[#171a26]" />
            Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-[#c8a656]" />
            Selected
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-[#1b1d29]" />
            Reserved
          </span>
        </div>

        {/* Payment Method Selection */}
        <div className="mt-5 rounded-xl border border-[#222533] bg-[#0d0f17] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Payment Option (INR)
          </p>

          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setPaymentMode('pay_at_venue');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                paymentMode === 'pay_at_venue'
                  ? 'border-[#c8a656] bg-[#c8a656]/15 text-[#f1d58c]'
                  : 'border-[#252838] bg-[#12141e] text-slate-400 hover:text-white'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              Pay on Event
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentMode('gateway');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                paymentMode === 'gateway'
                  ? 'border-[#c8a656] bg-[#c8a656]/15 text-[#f1d58c]'
                  : 'border-[#252838] bg-[#12141e] text-slate-400 hover:text-white'
              }`}
            >
              <Landmark className="h-3.5 w-3.5" />
              UPI / Card
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentMode('velvet_money');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                paymentMode === 'velvet_money'
                  ? 'border-[#c8a656] bg-[#c8a656]/15 text-[#f1d58c]'
                  : 'border-[#252838] bg-[#12141e] text-slate-400 hover:text-white'
              }`}
            >
              <Wallet className="h-3.5 w-3.5 text-emerald-400" />
              VelvetMoney
            </button>
          </div>

          {paymentMode === 'pay_at_venue' ? (
            <div className="mt-3 rounded-lg border border-[#c8a656]/25 bg-[#c8a656]/10 px-3 py-2.5 text-xs leading-relaxed text-[#e5c97b]">
              <strong>Pay on Event:</strong> Reserve your seats now and pay{' '}
              <strong>₹{subtotal.toFixed(2)}</strong> (cash or UPI) at the venue box office on the
              day of the event.
            </div>
          ) : paymentMode === 'velvet_money' ? (
            <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs leading-relaxed text-emerald-200">
              <strong>VelvetMoney Balance:</strong> ₹{Number(velvetMoneyBalance).toFixed(2)}.{' '}
              {velvetMoneyBalance >= subtotal
                ? `₹${subtotal.toFixed(2)} will be deducted instantly from your wallet.`
                : `You need ₹${(subtotal - velvetMoneyBalance).toFixed(2)} more in VelvetMoney for this booking.`}
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGatewayChannel('upi');
                    setError('');
                  }}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border py-1.5 text-xs font-medium ${
                    gatewayChannel === 'upi'
                      ? 'border-[#c8a656]/70 bg-[#171a26] text-white'
                      : 'border-[#252838] text-slate-400'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5 text-[#c8a656]" />
                  UPI (GPay / PhonePe)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGatewayChannel('card');
                    setError('');
                  }}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border py-1.5 text-xs font-medium ${
                    gatewayChannel === 'card'
                      ? 'border-[#c8a656]/70 bg-[#171a26] text-white'
                      : 'border-[#252838] text-slate-400'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5 text-[#c8a656]" />
                  Card (RuPay / Visa)
                </button>
              </div>

              {gatewayChannel === 'upi' ? (
                <div>
                  <label className="block text-[11px] text-slate-400">UPI ID</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="mt-1 w-full rounded-lg border border-[#252838] bg-[#12141e] px-3 py-2 text-xs text-white outline-none focus:border-[#c8a656]"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] text-slate-400">Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      className="mt-1 w-full rounded-lg border border-[#252838] bg-[#12141e] px-3 py-2 text-xs text-white outline-none focus:border-[#c8a656]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM/YY"
                      className="rounded-lg border border-[#252838] bg-[#12141e] px-3 py-2 text-xs text-white outline-none focus:border-[#c8a656]"
                    />
                    <input
                      type="password"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="CVV"
                      maxLength={4}
                      className="rounded-lg border border-[#252838] bg-[#12141e] px-3 py-2 text-xs text-white outline-none focus:border-[#c8a656]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        {!isAuthenticated && ticketCount > 0 && (
          <div className="mt-4 rounded-lg border border-[#c8a656]/30 bg-[#c8a656]/10 px-3 py-2 text-xs text-[#e5c97b]">
            Sign in or create an account to finalize your seat reservation.
          </div>
        )}

        {/* Checkout Footer */}
        <div className="mt-5 flex items-center justify-between border-t border-[#222533] pt-4">
          <div>
            <p className="text-xs text-slate-400">
              {useQuantityFallback
                ? `${quickTickets} general ticket${quickTickets > 1 ? 's' : ''}`
                : ticketCount > 0
                ? `${ticketCount} seat${ticketCount > 1 ? 's' : ''} (${selectedSeats.join(', ')})`
                : `Select up to ${maxSelectable} seats`}
            </p>
            <p className="text-lg font-semibold text-white">₹{subtotal.toFixed(2)}</p>
          </div>

          <button
            type="button"
            disabled={ticketCount === 0 || submitting || insufficientVelvetMoney}
            onClick={handleConfirm}
            className={`rounded-lg px-5 py-2.5 text-xs font-semibold transition ${
              ticketCount === 0 || submitting || insufficientVelvetMoney
                ? 'cursor-not-allowed bg-[#1b1d29] text-slate-500'
                : 'bg-[#c8a656] text-[#090a0f] hover:bg-[#dcbe73]'
            }`}
          >
            {submitting
              ? 'Processing...'
              : !isAuthenticated
              ? 'Sign In to Confirm'
              : paymentMode === 'pay_at_venue'
              ? 'Book (Pay on Event)'
              : `Pay ₹${subtotal.toFixed(0)} & Book`}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
