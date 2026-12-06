import { useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle,
  Send,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useRestaurant } from '../context/RestaurantContext';

export default function ContactPage() {
  const { restaurant } = useRestaurant();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const digits = String(restaurant.whatsappNumber || '919000000000').replace(/[^\d]/g, '');
  const whatsappHref = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hello ${restaurant.restaurantName}, I would like to know more about your restaurant.`
  )}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await apiRequest('/public/enquiries', {
        method: 'POST',
        body: form
      });
      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-900 py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
            Get in Touch (Demo Placeholders)
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-stonecream-100 sm:text-5xl">
            Contact &amp; Private Dining
          </h1>
          <p className="mt-3 text-sm text-stonecream-300">
            {restaurant.demoNotice}
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-5">
          {/* Contact Details + Map */}
          <div className="space-y-6 lg:col-span-2">
            <div className="space-y-4 rounded-3xl border border-charcoal-700 bg-charcoal-850 p-6 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-saffron-400" />
                <div>
                  <p className="font-semibold text-stonecream-100">Restaurant Address (Demo)</p>
                  <p className="mt-0.5 text-stonecream-300">{restaurant.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-saffron-400" />
                <div>
                  <p className="font-semibold text-stonecream-100">Phone Placeholder</p>
                  <p className="mt-0.5 text-stonecream-300">{restaurant.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-saffron-400" />
                <div>
                  <p className="font-semibold text-stonecream-100">Email Placeholder</p>
                  <p className="mt-0.5 text-stonecream-300">{restaurant.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-saffron-400" />
                <div className="w-full">
                  <p className="font-semibold text-stonecream-100">Opening Hours</p>
                  <div className="mt-2 space-y-1 text-xs text-stonecream-300">
                    {(restaurant.openingHours || []).map((h) => (
                      <div key={h.day} className="flex justify-between">
                        <span>{h.day}</span>
                        <span>{h.isOpen ? `${h.openTime} – ${h.closeTime}` : 'Closed'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#1F9D55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#198749]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
                <a
                  href={restaurant.mapDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-gold-400/35 px-5 py-2.5 text-xs font-semibold text-gold-300 hover:border-saffron-400"
                >
                  Open Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-charcoal-700 bg-charcoal-850">
              <iframe
                title="SAFFRON & STONE Demo Location Map"
                src={restaurant.mapEmbedUrl}
                className="h-64 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Customer Enquiry Form */}
          <div className="rounded-3xl border border-charcoal-700 bg-charcoal-850 p-6 sm:p-8 lg:col-span-3">
            <h2 className="font-display text-3xl font-semibold text-stonecream-100">
              Send an Enquiry
            </h2>
            <p className="mt-1 text-sm text-stonecream-300">
              Questions about private group dining, dietary requests, or custom events? Message our team directly.
            </p>

            {submitted && (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/35 p-4 text-sm text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>Thank you! Your enquiry has been saved and is visible in our Admin Dashboard.</span>
              </div>
            )}

            {errorMsg && (
              <div className="mt-5 rounded-xl border border-rose-500/35 bg-rose-950/35 p-4 text-sm text-rose-200">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Full name"
                    className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Private dining / Catering / Feedback"
                    className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
                  Message *
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your event, dietary needs, or question..."
                  className="w-full rounded-xl border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-saffron-500 to-terracotta-500 px-7 py-3 text-sm font-semibold text-charcoal-950 transition hover:brightness-110 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Sending...' : 'Send Enquiry'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
