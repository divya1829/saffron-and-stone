import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarCheck,
  UtensilsCrossed,
  Flame,
  ShieldCheck,
  Sparkles,
  Clock,
  MapPin,
  Phone,
  Star,
  ArrowRight
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import MenuCard from '../components/MenuCard';

const WHY_CHOOSE_US = [
  {
    icon: Flame,
    title: 'Live Charcoal & Clay Hearth',
    description:
      'Every marinade is roasted over glowing embers and slow-simmered in hand-hammered copper and stone vessels.'
  },
  {
    icon: Sparkles,
    title: 'Single-Origin Spices & Saffron',
    description:
      'Whole Pampore saffron, Malabar Tellicherry peppercorns, and heirloom spices roasted and stone-ground daily.'
  },
  {
    icon: ShieldCheck,
    title: 'Real-Time Table Reservations',
    description:
      'Instant capacity verification, transparent booking references, and WhatsApp updates when configured.'
  },
  {
    icon: UtensilsCrossed,
    title: 'Thoughtful Dietary Care',
    description:
      'Rich vegetarian and non-vegetarian selections with customizable spice profiles and celebration menus.'
  }
];

export default function HomePage() {
  const { restaurant, menuItems } = useRestaurant();
  const popularItems = menuItems.filter((item) => item.isBestseller && item.isAvailable).slice(0, 6);

  return (
    <div className="bg-charcoal-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-gold-400/15">
        <div className="absolute inset-0">
          <img
            src="/images/hero-dining.jpg"
            alt="SAFFRON & STONE luxury modern Indian dining interior"
            className="h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-charcoal-950 via-charcoal-950/85 to-charcoal-950/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900 via-transparent to-charcoal-950/60" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8 lg:py-40">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-charcoal-950/75 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-gold-300 backdrop-blur">
              <Flame className="h-3.5 w-3.5 text-saffron-400" />
              Premium Modern Indian Cuisine
            </span>

            <h1 className="mt-6 font-display text-5xl font-semibold tracking-tight text-stonecream-100 sm:text-6xl lg:text-7xl">
              <span className="saffron-gradient-text">{restaurant.restaurantName}</span>
            </h1>

            <p className="mt-3 font-display text-2xl italic text-gold-300 sm:text-3xl">
              {restaurant.tagline}
            </p>

            <p className="mt-6 text-base leading-relaxed text-stonecream-200 sm:text-lg">
              {restaurant.story}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/reservations"
                className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-saffron-500 to-terracotta-500 px-7 py-3.5 text-sm font-semibold text-charcoal-950 shadow-xl shadow-saffron-500/25 transition hover:scale-[1.02] hover:brightness-110"
              >
                <CalendarCheck className="h-4 w-4" />
                Book a Table
              </Link>
              <Link
                to="/menu"
                className="inline-flex items-center gap-2.5 rounded-full border border-gold-400/35 bg-charcoal-950/70 px-7 py-3.5 text-sm font-semibold text-stonecream-100 backdrop-blur transition hover:border-saffron-400 hover:text-saffron-400"
              >
                <UtensilsCrossed className="h-4 w-4" />
                Explore Menu
              </Link>
            </div>

            <p className="mt-6 text-xs text-stonecream-400">{restaurant.demoNotice}</p>
          </motion.div>
        </div>
      </section>

      {/* Popular Signature Dishes */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
              Chef&apos;s Signatures
            </p>
            <h2 className="mt-2 font-display text-4xl font-semibold text-stonecream-100 sm:text-5xl">
              Popular Culinary Creations
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gold-300 transition hover:text-saffron-400"
          >
            View Complete Menu
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {popularItems.map((item) => (
            <MenuCard key={item._id || item.slug} item={item} />
          ))}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="border-y border-gold-400/10 bg-charcoal-950/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
              The Saffron &amp; Stone Standard
            </p>
            <h2 className="mt-2 font-display text-4xl font-semibold text-stonecream-100 sm:text-5xl">
              Why Guests Choose Us
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_US.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-charcoal-700/80 bg-charcoal-850/80 p-6 transition hover:border-gold-400/35"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-saffron-500/15 text-saffron-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-semibold text-stonecream-100">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stonecream-300">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Experience Section */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-4">
            <img
              src="/images/biryani-feast.jpg"
              alt="Copper-sealed saffron dum biryani"
              className="h-64 w-full rounded-2xl object-cover sm:h-80"
            />
            <img
              src="/images/dessert-saffron.jpg"
              alt="Saffron pistachio dessert"
              className="mt-6 h-64 w-full rounded-2xl object-cover sm:h-80"
            />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
              Evening Atmosphere
            </p>
            <h2 className="mt-2 font-display text-4xl font-semibold text-stonecream-100 sm:text-5xl">
              Designed for Unhurried Gatherings
            </h2>
            <p className="mt-5 text-base leading-relaxed text-stonecream-300">
              From intimate candlelit tables for two to private celebration alcoves, our charcoal stone walls, brushed brass accents, and glowing terracotta warmth set the tone for memorable evenings.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-stonecream-200">
              {(restaurant.servicesAndFacilities || []).map((svc) => (
                <li key={svc} className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-saffron-400" />
                  {svc}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/about"
                className="rounded-full border border-gold-400/35 px-6 py-2.5 text-sm font-semibold text-gold-300 transition hover:border-saffron-400 hover:text-saffron-400"
              >
                Discover Our Story
              </Link>
              <Link
                to="/gallery"
                className="rounded-full bg-charcoal-800 px-6 py-2.5 text-sm font-semibold text-stonecream-100 transition hover:bg-charcoal-700"
              >
                View Gallery
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Illustrative Testimonials */}
      {restaurant.testimonials?.length > 0 && (
        <section className="border-t border-gold-400/10 bg-charcoal-950/60 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
                Illustrative Guest Reflections (Demo Data)
              </p>
              <h2 className="mt-2 font-display text-4xl font-semibold text-stonecream-100">
                Voices Around the Table
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {restaurant.testimonials.map((t, i) => (
                <div
                  key={i}
                  className="flex flex-col justify-between rounded-2xl border border-charcoal-700 bg-charcoal-850 p-6"
                >
                  <div>
                    <div className="flex gap-1 text-gold-400">
                      {Array.from({ length: t.rating || 5 }).map((_, s) => (
                        <Star key={s} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="mt-4 text-sm italic leading-relaxed text-stonecream-200">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-6 border-t border-charcoal-700/70 pt-3">
                    <p className="font-semibold text-stonecream-100">{t.guestName}</p>
                    <p className="text-xs text-stonecream-400">{t.occasion}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Hours & Location Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-3xl border border-gold-400/20 bg-gradient-to-br from-charcoal-850 to-charcoal-950 p-8 sm:p-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
              Visit &amp; Hours (Demo)
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-stonecream-100 sm:text-4xl">
              Plan Your Evening
            </h2>
            <div className="mt-6 space-y-3 text-sm text-stonecream-200">
              <p className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-saffron-400" />
                {restaurant.address}
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-saffron-400" />
                {restaurant.phone}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/reservations"
                className="rounded-full bg-saffron-500 px-6 py-2.5 text-sm font-semibold text-charcoal-950 hover:bg-saffron-400"
              >
                Reserve Now
              </Link>
              <Link
                to="/contact"
                className="rounded-full border border-gold-400/30 px-6 py-2.5 text-sm font-semibold text-stonecream-100 hover:border-saffron-400"
              >
                Directions &amp; Contact
              </Link>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {(restaurant.openingHours || []).map((h) => (
              <div
                key={h.day}
                className="flex items-center justify-between rounded-xl border border-charcoal-800 bg-charcoal-900/80 px-4 py-2.5 text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-stonecream-100">
                  <Clock className="h-3.5 w-3.5 text-gold-400" />
                  {h.day}
                </span>
                <span className="text-stonecream-300">
                  {h.isOpen ? `${h.openTime} – ${h.closeTime}` : 'Closed'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
