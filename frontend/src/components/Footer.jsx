import { Link } from 'react-router-dom';
import { Flame, MapPin, Phone, Mail, Clock, ShieldCheck } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';

export default function Footer() {
  const { restaurant } = useRestaurant();

  return (
    <footer className="border-t border-gold-400/15 bg-charcoal-950 text-stonecream-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Flame className="h-5 w-5 text-saffron-400" />
              <span className="font-display text-2xl font-semibold tracking-wider text-stonecream-100">
                {restaurant.restaurantName}
              </span>
            </div>
            <p className="text-sm italic text-gold-300">{restaurant.tagline}</p>
            <p className="text-xs leading-relaxed text-stonecream-400">
              {restaurant.demoNotice}
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-gold-400/20 px-3 py-1 text-xs hover:border-saffron-400 hover:text-saffron-400"
              >
                Instagram
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-gold-400/20 px-3 py-1 text-xs hover:border-saffron-400 hover:text-saffron-400"
              >
                Facebook
              </a>
            </div>
          </div>

          <div>
            <h3 className="mb-4 font-display text-lg font-semibold text-stonecream-100">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/about" className="hover:text-saffron-400">Our Story &amp; Chef</Link></li>
              <li><Link to="/menu" className="hover:text-saffron-400">Interactive Menu</Link></li>
              <li><Link to="/gallery" className="hover:text-saffron-400">Dining Gallery</Link></li>
              <li><Link to="/reservations" className="hover:text-saffron-400">Reserve a Table</Link></li>
              <li><Link to="/contact" className="hover:text-saffron-400">Contact &amp; Enquiries</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-display text-lg font-semibold text-stonecream-100">
              Contact (Demo)
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-saffron-400" />
                <span>{restaurant.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-saffron-400" />
                <span>{restaurant.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-saffron-400" />
                <span>{restaurant.email}</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-display text-lg font-semibold text-stonecream-100">
              Opening Hours
            </h3>
            <ul className="space-y-1.5 text-xs">
              {(restaurant.openingHours || []).map((entry) => (
                <li key={entry.day} className="flex items-center justify-between gap-2 border-b border-charcoal-800 pb-1">
                  <span className="flex items-center gap-1.5 text-stonecream-200">
                    <Clock className="h-3 w-3 text-gold-400" />
                    {entry.day}
                  </span>
                  <span className="text-stonecream-400">
                    {entry.isOpen ? `${entry.openTime} – ${entry.closeTime}` : 'Closed'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-charcoal-800 pt-6 text-xs text-stonecream-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {restaurant.restaurantName}. Demo Restaurant Platform.</p>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-stonecream-400 transition hover:text-gold-300"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Owner Admin Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}
