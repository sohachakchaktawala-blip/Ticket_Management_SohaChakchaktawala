import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';

const ROWS = ['A', 'B', 'C', 'D'];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function BookingModal({
  event,
  isAuthenticated,
  onRequireAuth,
  onClose,
  onConfirm,
}) {
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const occupiedSet = useMemo(
    () => new Set(event.occupied_seats || []),
    [event.occupied_seats]
  );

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

  const ticketCount = selectedSeats.length;
  const subtotal = useMemo(
    () => ticketCount * event.ticket_price,
    [ticketCount, event.ticket_price]
  );

  const handleConfirm = async () => {
    if (ticketCount === 0 || submitting) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onConfirm({
        event,
        seats: selectedSeats,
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
        className="w-full max-w-lg rounded-2xl border border-[#252838] bg-[#12141e] p-6 text-[#f5f3ee] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#222533] pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#c8a656]">
              {event.format} • {event.venue}
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-white">{event.name}</h3>
            <p className="mt-0.5 text-xs text-slate-400">{event.display_date}</p>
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

        {/* Interactive Seat Map */}
        <div className="mt-5 space-y-2.5">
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

        {/* Seat Legend */}
        <div className="mt-5 flex justify-center gap-6 text-[11px] text-slate-400">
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
        <div className="mt-6 flex items-center justify-between border-t border-[#222533] pt-4">
          <div>
            <p className="text-xs text-slate-400">
              {ticketCount > 0
                ? `${ticketCount} seat${ticketCount > 1 ? 's' : ''} (${selectedSeats.join(', ')})`
                : `Select up to ${maxSelectable} seats`}
            </p>
            <p className="text-lg font-semibold text-white">${subtotal.toFixed(2)}</p>
          </div>

          <button
            type="button"
            disabled={ticketCount === 0 || submitting}
            onClick={handleConfirm}
            className={`rounded-lg px-5 py-2.5 text-xs font-semibold transition ${
              ticketCount === 0 || submitting
                ? 'cursor-not-allowed bg-[#1b1d29] text-slate-500'
                : 'bg-[#c8a656] text-[#090a0f] hover:bg-[#dcbe73]'
            }`}
          >
            {submitting
              ? 'Reserving...'
              : isAuthenticated
              ? 'Confirm Booking'
              : 'Sign In to Confirm'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
