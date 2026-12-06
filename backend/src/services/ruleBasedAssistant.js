function formatDishLine(item) {
  const diet = item.isVegetarian ? 'Veg' : 'Non-Veg';
  const badge = item.isBestseller ? ' ★ Bestseller' : '';
  return `• ${item.name} (${diet}${badge}) — ₹${item.priceInr}`;
}

function listDishes(items, limit = 8) {
  if (!items.length) return 'No matching available dishes are currently listed.';
  const shown = items.slice(0, limit).map(formatDishLine).join('\n');
  const extra = items.length > limit ? `\n...and ${items.length - limit} more on our Menu page.` : '';
  return `${shown}${extra}`;
}

export function generateRuleBasedReply({ message, settings, menuItems, history = [] }) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const availableItems = menuItems.filter((item) => item.isAvailable);

  // Check if user is asking directly about a specific dish in the live menu
  const matchedDishes = availableItems.filter((item) => {
    const words = item.name.toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
    return (
      lower.includes(item.name.toLowerCase()) ||
      words.some((w) => lower.includes(w))
    );
  });

  // 1. Reservation / Table Booking queries (never claim booking is confirmed)
  if (/(book|reserve|reservation|table|seat|slot|availability|confirm|cancel)/i.test(lower)) {
    const guestsMatch =
      lower.match(/\b(\d{1,2})\s*(?:guests?|people|persons?|pax)\b/) ||
      lower.match(/\bfor\s+(\d{1,2})\b/);
    const guests = guestsMatch ? Number(guestsMatch[1]) : null;
    const partyNote = guests
      ? `I've noted your interest in a table for ${guests} ${guests === 1 ? 'guest' : 'guests'}. `
      : '';

    return [
      `${partyNote}Please note that I cannot confirm a reservation directly in chat — all bookings go through our live server-side availability check.`,
      `• Reservable Time Slots: ${(settings.timeSlots || []).join(', ')}`,
      `• Max Online Party Size: ${settings.maxGuestsPerBooking} guests`,
      `• Confirmation Flow: ${
        settings.requireOwnerApproval
          ? 'Bookings start as Pending until confirmed by our team (you can track live status updates on the Reservations page).'
          : 'Bookings are confirmed immediately when capacity is available.'
      }`,
      'Click the "Book a Table" button below to select your date, slot, and enter your contact details.'
    ].join('\n');
  }

  // 2. Opening Hours / Timings
  if (/(time|timing|hour|open|close|closing|schedule|lunch|dinner|when)/i.test(lower)) {
    const hoursLines = (settings.openingHours || [])
      .map((h) => `• ${h.day}: ${h.isOpen ? `${h.openTime} – ${h.closeTime}` : 'Closed'}`)
      .join('\n');
    return [
      `Here are the current configured timings for ${settings.restaurantName}:`,
      hoursLines,
      `Reservable slots: ${(settings.timeSlots || []).join(', ')}.`
    ].join('\n');
  }

  // 3. Location, Address, Contact & WhatsApp
  if (/(address|location|where|direction|map|phone|call|email|contact|whatsapp|reach)/i.test(lower)) {
    return [
      `Here are the demo contact details for ${settings.restaurantName}:`,
      `• Address: ${settings.address}`,
      `• Phone: ${settings.phone}`,
      `• WhatsApp Click-to-Chat: +${settings.whatsappNumber} (also available via the floating WhatsApp button)`,
      `• Email: ${settings.email}`,
      'You can also view the interactive map and send an enquiry on our Contact page.'
    ].join('\n');
  }

  // 4. Non-Vegetarian queries (check before vegetarian because "non-vegetarian" contains "vegetarian")
  if (/(non[-\s]?veg|non[-\s]?vegetarian|chicken|lamb|mutton|prawn|meat|seafood)/i.test(lower)) {
    const nonVegItems = availableItems.filter((i) => !i.isVegetarian);
    const filtered = /(chicken|lamb|mutton|prawn)/i.test(lower)
      ? nonVegItems.filter((i) =>
          (i.name + ' ' + i.description).toLowerCase().includes(
            lower.match(/(chicken|lamb|mutton|prawn)/i)[1]
          )
        )
      : nonVegItems;
    return [
      `We offer ${nonVegItems.length} non-vegetarian dishes prepared over charcoal and slow-simmered gravies:`,
      listDishes(filtered.length ? filtered : nonVegItems, 8),
      'Would you like to filter the full menu or reserve a table?'
    ].join('\n');
  }

  // 5. Vegetarian queries
  if (/(veg|vegetarian|paneer|dal|plant|jain|jackfruit|aubergine|spinach)/i.test(lower)) {
    const vegItems = availableItems.filter((i) => i.isVegetarian);
    const starters = vegItems.filter((i) => i.category === 'Starters');
    const mains = vegItems.filter((i) =>
      ['Vegetarian', 'Main Course', 'Biryani and Rice'].includes(i.category)
    );
    return [
      `We have ${vegItems.length} vegetarian options across starters, mains, biryanis, desserts, and beverages! Here are highlights:`,
      starters.length ? `Starters:\n${listDishes(starters, 3)}` : '',
      mains.length ? `Mains & Biryani:\n${listDishes(mains, 5)}` : '',
      'We also accommodate Jain-friendly customizations on request. Explore the Menu page to filter all Vegetarian dishes.'
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  // 6. Category-specific queries
  if (/(biryani|rice|dum|pulao)/i.test(lower)) {
    const items = availableItems.filter((i) => i.category === 'Biryani and Rice');
    return `Our Biryani & Rice selections:\n${listDishes(items)}`;
  }

  if (/(starter|appetizer|tikka|kebab)/i.test(lower)) {
    const items = availableItems.filter((i) => i.category === 'Starters');
    return `Our Starters:\n${listDishes(items)}`;
  }

  if (/(dessert|sweet|gulab|rasmalai|kulfi)/i.test(lower)) {
    const items = availableItems.filter((i) => i.category === 'Desserts');
    return `Our Artisanal Desserts:\n${listDishes(items)}`;
  }

  if (/(beverage|drink|lassi|chai|tea|mocktail|elixir|cooler)/i.test(lower)) {
    const items = availableItems.filter((i) => i.category === 'Beverages');
    return `Our Beverages & Spice Elixirs:\n${listDishes(items)}`;
  }

  if (/(main course|curry|naan|roti|bread|gravy)/i.test(lower)) {
    const items = availableItems.filter((i) =>
      ['Main Course', 'Vegetarian', 'Non-Vegetarian'].includes(i.category)
    );
    return `Popular Main Courses & Breads:\n${listDishes(items, 8)}`;
  }

  // 7. Specific dish match
  if (matchedDishes.length > 0 && /(price|cost|how much|what is|tell me about|ingredients|spicy)/i.test(lower)) {
    return matchedDishes
      .slice(0, 4)
      .map(
        (d) =>
          `• ${d.name} (${d.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}, ${d.category}) — ₹${d.priceInr}\n  Spice: ${d.spiceLevel}. ${d.description}`
      )
      .join('\n\n');
  }

  // 8. Bestsellers / Menu / Prices
  if (/(bestseller|popular|recommend|signature|special|menu|price|dish|food)/i.test(lower)) {
    const bestsellers = availableItems.filter((i) => i.isBestseller);
    return [
      `Here are our signature bestseller dishes at ${settings.restaurantName} (prices in INR):`,
      listDishes(bestsellers.length ? bestsellers : availableItems, 7),
      'Visit the Menu page to search all 7 categories or filter by Vegetarian / Non-Vegetarian.'
    ].join('\n');
  }

  // 9. Services, Occasions, Chef & Facilities
  if (/(occasion|birthday|anniversary|private|party|facility|facilities|parking|service|chef|story|about)/i.test(lower)) {
    return [
      `${settings.restaurantName} — "${settings.tagline}"`,
      `• Culinary Lead: ${settings.chefName} — ${settings.chefBio}`,
      `• Services & Facilities:\n${(settings.servicesAndFacilities || []).map((s) => `  - ${s}`).join('\n')}`,
      `• Booking Policy: ${settings.bookingPolicyText}`
    ].join('\n\n');
  }

  // 10. Greeting
  if (/^(hi|hello|hey|namaste|good\s+(morning|afternoon|evening))\b/i.test(lower)) {
    const turnNote = history.length > 0 ? 'Welcome back! ' : '';
    return `${turnNote}Namaste and welcome to ${settings.restaurantName}! I am our Free Demo Virtual Assistant powered by live restaurant & menu data. Ask me about vegetarian/non-vegetarian dishes, biryani, prices, timings, location, or click "Book a Table" to request a reservation.`;
  }

  // Fallback with matched dishes if any, or helpful topic guide
  if (matchedDishes.length > 0) {
    return `Here is what we have matching your query:\n${listDishes(matchedDishes, 5)}`;
  }

  return [
    `I'm the ${settings.restaurantName} Demo Virtual Assistant. I can answer questions using our live menu and restaurant settings on:`,
    '• Menu items, prices (INR), Vegetarian & Non-Vegetarian options, Biryanis, Desserts, and Beverages',
    '• Opening hours and available dining slots',
    '• Location, demo contact details, and free WhatsApp click-to-chat',
    '• Facilities, private dining, and how to request a table reservation',
    'Try clicking one of the suggested questions below or click "Book a Table" to reserve!'
  ].join('\n');
}
