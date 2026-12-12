import React from 'react';
import { Calendar, Clock, MapPin, Pencil, PlusCircle, Trash2 } from 'lucide-react';

export default function EventCard({
  event,
  onBook,
  isAdmin = false,
  onEdit,
  onAddSeats,
  onDelete,
}) {
  const soldOut = event.seats_available === 0;
  const isPast = event.date_time && new Date(event.date_time).getTime() <= Date.now();
  const unavailable = soldOut || isPast;
  const pct = Math.min(100, Math.round((event.seats_available / event.total_seats) * 100));

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#222533] bg-[#12141e] transition duration-200 hover:border-[#c8a656]/50">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0c0d14]">
        <img
          src={event.image}
          alt={event.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#12141e] via-transparent to-black/25" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-md bg-black/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e5c97b] backdrop-blur-sm">
            {event.format}
          </span>
          <span className="rounded-md bg-black/60 px-2.5 py-1 text-[11px] capitalize text-slate-200 backdrop-blur-sm">
            {event.category}
          </span>
        </div>

        <span className="absolute right-3 top-3 rounded bg-black/65 px-2 py-0.5 font-mono text-[10px] text-slate-300 backdrop-blur-sm">
          {event.event_code}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="font-serif text-xl font-semibold leading-snug text-[#f5f3ee]">
            {event.name}
          </h3>

          <div className="mt-3 space-y-1.5 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#c8a656]" />
              <span>{event.venue}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#c8a656]" />
                {event.display_date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-500" />
                {event.duration}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Seats available</span>
              <span className={soldOut ? 'font-medium text-rose-400' : 'text-slate-200'}>
                {soldOut ? 'Sold out' : `${event.seats_available} of ${event.total_seats}`}
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#222533]">
              <div
                className={`h-full rounded-full ${soldOut ? 'bg-rose-500' : 'bg-[#c8a656]'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#222533] pt-4">
          <div>
            <span className="text-[11px] text-slate-400">From</span>
            <div className="text-lg font-semibold text-white">₹{event.ticket_price}</div>
          </div>

          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <>
                {onAddSeats && (
                  <button
                    type="button"
                    onClick={() => onAddSeats(event)}
                    title="Add seats (+10)"
                    className="rounded-lg border border-[#2b2f40] p-2 text-[#c8a656] transition hover:border-[#c8a656]/50 hover:bg-[#1a1d2b]"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                  </button>
                )}
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(event)}
                    title="Edit event"
                    className="rounded-lg border border-[#2b2f40] p-2 text-slate-300 transition hover:border-[#c8a656]/50 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(event.id)}
                    title="Delete event"
                    className="rounded-lg border border-rose-500/30 p-2 text-rose-300 transition hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              disabled={unavailable}
              onClick={() => onBook(event)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                unavailable
                  ? 'cursor-not-allowed bg-[#1b1e2b] text-slate-500'
                  : 'bg-[#c8a656] text-[#090a0f] hover:bg-[#dcbe73]'
              }`}
            >
              {isPast ? 'Ended' : soldOut ? 'Sold Out' : 'Select Seats'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
