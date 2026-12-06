import { useState } from 'react';
import { X } from 'lucide-react';

const GALLERY_ITEMS = [
  {
    id: 1,
    src: '/images/hero-dining.jpg',
    title: 'Candlelit Stone Dining Room',
    category: 'Interiors',
    caption: 'Warm terracotta pendant lamps and charcoal stone walls set an intimate evening mood.'
  },
  {
    id: 2,
    src: '/images/starter-tikka.jpg',
    title: 'Charred Tandoori Skewers',
    category: 'Food',
    caption: 'Smoky paneer and chicken tikka glazed with Kashmiri saffron yogurt.'
  },
  {
    id: 3,
    src: '/images/biryani-feast.jpg',
    title: 'Copper-Sealed Saffron Dum Biryani',
    category: 'Food',
    caption: 'Slow-steamed aged basmati unveiled beneath a crisp golden pastry crust.'
  },
  {
    id: 4,
    src: '/images/curry-main.jpg',
    title: 'Hearth Dal Makhani & Garlic Naan',
    category: 'Dining Experience',
    caption: 'Artisanal stoneware bowls paired with blistered ghee-brushed naan.'
  },
  {
    id: 5,
    src: '/images/dessert-saffron.jpg',
    title: 'Saffron Pistachio Rasmalai',
    category: 'Food',
    caption: 'Delicate rabri-soaked sponge finished with edible gold leaf and rose petals.'
  },
  {
    id: 6,
    src: '/images/beverage-cocktail.jpg',
    title: 'Artisanal Spice Elixirs',
    category: 'Chef & Kitchen',
    caption: 'Smoked saffron mango lassi and spiced tamarind star-anise coolers crafted at our bar.'
  }
];

const CATEGORIES = ['All', 'Food', 'Interiors', 'Dining Experience', 'Chef & Kitchen'];

export default function GalleryPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [lightboxItem, setLightboxItem] = useState(null);

  const items =
    activeCategory === 'All'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === activeCategory);

  return (
    <div className="min-h-screen bg-charcoal-900 py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400">
            Visual Atmosphere
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-stonecream-100 sm:text-5xl">
            Gallery &amp; Ambiance
          </h1>
          <p className="mt-3 text-sm text-stonecream-300">
            A glimpse inside our hearth kitchen, signature dishes, and warm stone dining room.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeCategory === cat
                  ? 'bg-saffron-500 text-charcoal-950'
                  : 'border border-charcoal-700 bg-charcoal-850 text-stonecream-300 hover:border-gold-400/40'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxItem(item)}
              className="group relative overflow-hidden rounded-2xl border border-charcoal-700 bg-charcoal-850 text-left transition hover:border-gold-400/40"
            >
              <div className="h-72 overflow-hidden">
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-saffron-400">
                  {item.category}
                </span>
                <h2 className="mt-1 font-display text-2xl font-semibold text-stonecream-100">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-stonecream-300">
                  {item.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-3xl overflow-hidden rounded-2xl border border-gold-400/30 bg-charcoal-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close lightbox"
              className="absolute right-3 top-3 rounded-full bg-charcoal-950/80 p-2 text-stonecream-100 hover:text-saffron-400"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxItem.src}
              alt={lightboxItem.title}
              className="max-h-[70vh] w-full object-cover"
            />
            <div className="p-5">
              <span className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
                {lightboxItem.category}
              </span>
              <h3 className="mt-1 font-display text-2xl font-semibold text-stonecream-100">
                {lightboxItem.title}
              </h3>
              <p className="mt-1 text-sm text-stonecream-300">{lightboxItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
