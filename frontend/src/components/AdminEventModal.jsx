import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function AdminEventModal({ eventToEdit = null, onClose, onSave }) {
  const isEditing = Boolean(eventToEdit);

  const [eventCode, setEventCode] = useState(eventToEdit?.event_code || '');
  const [name, setName] = useState(eventToEdit?.name || '');
  const [venue, setVenue] = useState(eventToEdit?.venue || '');
  const [category, setCategory] = useState(eventToEdit?.category || 'cinema');
  const [format, setFormat] = useState(eventToEdit?.format || '35MM');
  const [duration, setDuration] = useState(eventToEdit?.duration || '2h 00m');
  const [displayDate, setDisplayDate] = useState(
    eventToEdit?.display_date || 'Jan 18, 2027 • 8:30 PM'
  );
  const [dateTime, setDateTime] = useState(
    eventToEdit?.date_time ? eventToEdit.date_time.slice(0, 16) : '2027-01-18T20:30'
  );
  const [ticketPrice, setTicketPrice] = useState(
    eventToEdit?.ticket_price !== undefined ? String(eventToEdit.ticket_price) : '450'
  );
  const [totalSeats, setTotalSeats] = useState(
    eventToEdit?.total_seats !== undefined ? String(eventToEdit.total_seats) : '60'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...(eventCode.trim() ? { event_code: eventCode.trim().toUpperCase() } : {}),
        name,
        venue,
        category,
        format,
        duration,
        display_date: displayDate,
        date_time: new Date(dateTime).toISOString(),
        ticket_price: Number(ticketPrice),
        total_seats: Number(totalSeats),
      };

      await onSave(payload, eventToEdit?.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save event.');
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
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#252838] bg-[#12141e] p-6 text-[#f5f3ee] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#222533] pb-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#c8a656]">
              Admin Event Manager
            </p>
            <h3 className="font-serif text-2xl font-semibold text-white">
              {isEditing ? 'Edit Screening' : 'Add New Screening'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-300">Event Title</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Noir Midnight Retrospective"
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Event Code</label>
              <input
                type="text"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="AUTO"
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 font-mono text-xs uppercase text-white outline-none focus:border-[#c8a656]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">Venue</label>
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., Grand Imperial Theatre"
              className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
              >
                <option value="cinema">Cinema</option>
                <option value="soundtrack">Soundtrack</option>
                <option value="pop expo">Pop Expo</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Format</label>
              <input
                type="text"
                required
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                placeholder="35MM"
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300">Schedule Date/Time</label>
              <input
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-xs text-white outline-none focus:border-[#c8a656]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Display Label</label>
              <input
                type="text"
                required
                value={displayDate}
                onChange={(e) => setDisplayDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-xs text-white outline-none focus:border-[#c8a656]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300">Duration</label>
              <input
                type="text"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Price (₹)</label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Total Seats</label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252838] bg-[#090a0f] px-3 py-2 text-sm text-white outline-none focus:border-[#c8a656]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-lg bg-[#c8a656] py-2.5 text-xs font-semibold text-[#090a0f] transition hover:bg-[#dcbe73] disabled:opacity-50"
          >
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Publish Event'}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
