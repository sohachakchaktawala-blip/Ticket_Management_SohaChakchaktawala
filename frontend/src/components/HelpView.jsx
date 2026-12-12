import React from 'react';
import { CreditCard, HelpCircle, RefreshCw, ShieldCheck, Ticket } from 'lucide-react';

const FAQS = [
  {
    icon: Ticket,
    title: 'How do I book tickets & pick seats?',
    body: 'Open any upcoming event on the Events page and click "Select Seats". Pick up to 6 available seats on the interactive auditorium map, choose your payment option, and confirm your booking.',
  },
  {
    icon: CreditCard,
    title: 'What INR payment options are supported?',
    body: 'You can reserve with "Pay on Event" (pay cash or UPI at the venue box office), pay online via "UPI / Card" (GPay, PhonePe, RuPay, Visa), or pay instantly using your "VelvetMoney" wallet balance.',
  },
  {
    icon: RefreshCw,
    title: 'How do cancellations & refunds work?',
    body: 'Go to "My Bookings" and click "Cancel" any time before the event starts. For paid bookings, you can choose an instant credit to your VelvetMoney wallet or a Bank Account refund (3–5 business days with your Account Number & IFSC). Seats are immediately released.',
  },
  {
    icon: ShieldCheck,
    title: 'How do Admin controls work?',
    body: 'Accounts registered with the Admin role can publish new screenings ("Add Event"), edit event schedules/prices, add extra seats to existing events, and delete events.',
  },
];

export default function HelpView({ onGoToEvents, onGoToBookings, onGoToProfile }) {
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-12">
      <div className="border-b border-[#1d202d] pb-5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c8a656]">
          <HelpCircle className="h-4 w-4" />
          Support &amp; Guide
        </div>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-white">
          Help Center &amp; FAQs
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Everything you need to know about bookings, VelvetMoney refunds, and venue passes.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {FAQS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-[#222533] bg-[#12141e] p-6"
            >
              <div className="flex items-center gap-2.5 text-[#c8a656]">
                <Icon className="h-4 w-4" />
                <h2 className="font-serif text-lg font-semibold text-white">{item.title}</h2>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{item.body}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#222533] bg-[#12141e] p-6">
        <div>
          <h3 className="font-serif text-lg font-semibold text-white">Need to manage a pass?</h3>
          <p className="text-xs text-slate-400">
            Jump directly to your bookings, wallet profile, or upcoming screenings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onGoToEvents}
            className="rounded-lg bg-[#c8a656] px-4 py-2 text-xs font-semibold text-[#090a0f] hover:bg-[#dcbe73]"
          >
            Browse Events
          </button>
          <button
            type="button"
            onClick={onGoToBookings}
            className="rounded-lg border border-[#252838] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-[#171a26]"
          >
            My Bookings
          </button>
          <button
            type="button"
            onClick={onGoToProfile}
            className="rounded-lg border border-[#252838] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-[#171a26]"
          >
            Profile &amp; Wallet
          </button>
        </div>
      </div>
    </main>
  );
}
