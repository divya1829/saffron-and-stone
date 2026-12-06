import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Flame, CalendarCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRestaurant } from '../context/RestaurantContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Menu', to: '/menu' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Reservations', to: '/reservations' },
  { label: 'Contact', to: '/contact' }
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { restaurant } = useRestaurant();

  return (
    <header className="sticky top-0 z-40 border-b border-gold-400/15 bg-charcoal-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex items-center gap-3"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-400/40 bg-gradient-to-br from-saffron-500/20 to-terracotta-600/20 text-saffron-400 transition-transform group-hover:scale-105">
            <Flame className="h-5 w-5" />
          </span>
          <div>
            <span className="block font-display text-xl font-semibold tracking-wider text-stonecream-100 sm:text-2xl">
              {restaurant.restaurantName}
            </span>
            <span className="block text-[10px] uppercase tracking-[0.25em] text-gold-300/80">
              Modern Indian Hearth
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium tracking-wide transition-colors ${
                  isActive
                    ? 'text-saffron-400'
                    : 'text-stonecream-300 hover:text-stonecream-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/reservations"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-saffron-500 to-terracotta-500 px-5 py-2.5 text-sm font-semibold text-charcoal-950 shadow-lg shadow-saffron-500/20 transition hover:brightness-110"
          >
            <CalendarCheck className="h-4 w-4" />
            Book a Table
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gold-400/20 text-stonecream-100 lg:hidden"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-gold-400/15 bg-charcoal-900 lg:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-lg px-3 py-2.5 text-base font-medium ${
                      isActive
                        ? 'bg-saffron-500/15 text-saffron-400'
                        : 'text-stonecream-200 hover:bg-charcoal-800'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/reservations"
                onClick={() => setMobileOpen(false)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-saffron-500 to-terracotta-500 px-5 py-3 text-sm font-semibold text-charcoal-950"
              >
                <CalendarCheck className="h-4 w-4" />
                Book a Table
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
