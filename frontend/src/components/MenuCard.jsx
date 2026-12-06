import { Flame, Sparkles } from 'lucide-react';

export default function MenuCard({ item }) {
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-charcoal-850/90 transition duration-300 hover:-translate-y-1 hover:border-gold-400/40 ${
        item.isAvailable ? 'border-charcoal-700' : 'border-charcoal-800 opacity-65'
      }`}
    >
      <div className="relative h-52 overflow-hidden bg-charcoal-900">
        <img
          src={item.imageUrl}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/90 via-charcoal-950/20 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${
              item.isVegetarian
                ? 'border-emerald-400/40 bg-emerald-950/75 text-emerald-300'
                : 'border-rose-400/40 bg-rose-950/75 text-rose-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                item.isVegetarian ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
            />
            {item.isVegetarian ? 'Veg' : 'Non-Veg'}
          </span>

          {item.isBestseller && (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/40 bg-charcoal-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-gold-300 backdrop-blur-md">
              <Sparkles className="h-3 w-3 text-saffron-400" />
              Bestseller
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <span className="rounded-md bg-charcoal-950/80 px-2 py-0.5 text-[11px] font-medium text-stonecream-300 backdrop-blur">
            {item.category}
          </span>
          <span className="font-mono text-base font-semibold text-gold-300">
            &#8377;{item.priceInr}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-stonecream-100">
              {item.name}
            </h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-stonecream-300">
            {item.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-charcoal-700/70 pt-3 text-xs">
          <span className="flex items-center gap-1 text-stonecream-400">
            <Flame className="h-3.5 w-3.5 text-terracotta-500" />
            {item.spiceLevel || 'Medium'}
          </span>
          <span
            className={`font-medium ${
              item.isAvailable ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {item.isAvailable ? 'Available' : 'Currently Unavailable'}
          </span>
        </div>
      </div>
    </article>
  );
}
