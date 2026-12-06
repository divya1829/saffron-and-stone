import { Link } from 'react-router-dom';
import { Flame, Leaf, Award, Users } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';

export default function AboutPage() {
  const { restaurant } = useRestaurant();

  return (
    <div className="bg-charcoal-900 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
            Our Heritage &amp; Craft
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-stonecream-100 sm:text-6xl">
            The Story of {restaurant.restaurantName}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-stonecream-300 sm:text-lg">
            {restaurant.story}
          </p>
        </div>

        {/* Atmosphere Banner */}
        <div className="mt-12 grid gap-6 lg:grid-cols-5">
          <div className="overflow-hidden rounded-3xl border border-gold-400/20 lg:col-span-3">
            <img
              src="/images/hero-dining.jpg"
              alt="SAFFRON & STONE dining room ambiance"
              className="h-80 w-full object-cover sm:h-[420px]"
            />
          </div>
          <div className="flex flex-col justify-between rounded-3xl border border-charcoal-700 bg-charcoal-850 p-8 lg:col-span-2">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
                <Award className="h-4 w-4 text-saffron-400" />
                Culinary Direction
              </span>
              <h2 className="mt-3 font-display text-3xl font-semibold text-stonecream-100">
                {restaurant.chefName}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-stonecream-300">
                {restaurant.chefBio}
              </p>
            </div>
            <div className="mt-8 border-t border-charcoal-700 pt-5">
              <p className="text-xs italic text-stonecream-400">
                &ldquo;A great spice blend whispers rather than shouts—smoke, saffron, and patience do the rest.&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* Philosophy Pillars */}
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-charcoal-700 bg-charcoal-850 p-7">
            <Flame className="h-6 w-6 text-saffron-400" />
            <h3 className="mt-4 font-display text-2xl font-semibold text-stonecream-100">
              Food Philosophy
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stonecream-300">
              We honor slow-simmered gravies, live charcoal searing, and dum pastry-sealed biryanis—balancing depth of flavor with clean modern plating.
            </p>
          </div>
          <div className="rounded-2xl border border-charcoal-700 bg-charcoal-850 p-7">
            <Leaf className="h-6 w-6 text-emerald-400" />
            <h3 className="mt-4 font-display text-2xl font-semibold text-stonecream-100">
              Fresh Ingredients
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stonecream-300">
              Seasonal produce, cultured A2 ghee, house-pressed paneer, and whole single-origin spices sourced directly from regional harvests.
            </p>
          </div>
          <div className="rounded-2xl border border-charcoal-700 bg-charcoal-850 p-7">
            <Users className="h-6 w-6 text-gold-400" />
            <h3 className="mt-4 font-display text-2xl font-semibold text-stonecream-100">
              Dining Experience
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stonecream-300">
              Warm stone architecture, attentive service, and curated zero-proof spice elixirs crafted for milestone dinners and casual evenings alike.
            </p>
          </div>
        </div>

        {/* Visual Showcase */}
        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          <img
            src="/images/starter-tikka.jpg"
            alt="Tandoori starters plated on slate"
            className="h-64 w-full rounded-2xl object-cover"
          />
          <img
            src="/images/curry-main.jpg"
            alt="Slow-simmered curries and garlic naan"
            className="h-64 w-full rounded-2xl object-cover"
          />
          <img
            src="/images/beverage-cocktail.jpg"
            alt="Signature saffron mango lassi and spiced cooler"
            className="h-64 w-full rounded-2xl object-cover"
          />
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold-400/20 bg-charcoal-850 p-8">
          <div>
            <h3 className="font-display text-2xl font-semibold text-stonecream-100">
              Experience {restaurant.restaurantName} Tonight
            </h3>
            <p className="mt-1 text-sm text-stonecream-300">
              Reserve your preferred dining time online in under a minute.
            </p>
          </div>
          <Link
            to="/reservations"
            className="rounded-full bg-gradient-to-r from-saffron-500 to-terracotta-500 px-6 py-3 text-sm font-semibold text-charcoal-950 hover:brightness-110"
          >
            Book a Table
          </Link>
        </div>
      </div>
    </div>
  );
}
