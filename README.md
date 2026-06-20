# Ember & Vine — Restaurant Booking & Menu Pre-Order System

A front-end prototype that lets a restaurant guest pick a table off a live floor plan, fill in a reservation, and pre-order from the menu — all in one flow, before they arrive.

Built as a CIA-IB submission for **MCA413-1 · Full Stack Development**, CHRIST (Deemed to be University), Bangalore.

**Live demo:** https://k-khushi07.github.io/EmberVine/

---

## Problem It Solves

Booking a table and deciding what to eat are usually two separate steps — you reserve first, then figure out your order once you're seated. That adds delay during busy hours. Ember & Vine combines both into a single flow: choose a table from the floor plan, fill in your details, and optionally add dishes to a pre-order that gets attached to your reservation.

## Features

- Interactive floor plan — clickable tables (Open / Selected / Booked), each labelled with seating capacity
- Reservation form with required-field validation and inline guidance (e.g. blocks submission until a table is picked)
- Booking confirmation modal summarizing name, date, time, table number, and any attached order
- Menu section with category filters (Starters, Wood-fired mains, Vegetarian, Dessert, Drinks) and live search
- Pre-order cart with running total, item removal, and a one-click "Attach to reservation"
- "Saved on this device" — name/email/phone are stored locally (`localStorage`) so the form pre-fills on return visits, with a "Forget my details" option
- Responsive layout that adapts down to a single column on smaller screens

## Tech Stack

- **HTML5** — semantic structure (`header`, `nav`, `main`, `section`, `form`)
- **CSS3** — hand-written, custom properties, Flexbox/Grid, media queries
- **JavaScript (ES6)** — vanilla, no framework — DOM manipulation, event handling, state management for the cart and table selection
- **HTML5 Web Storage API** (`localStorage`) for the saved-details feature
- **GitHub Pages** for deployment

## Running Locally

No build step required.

```bash
git clone https://github.com/k-khushi07/EmberVine.git
cd EmberVine
```

Then just open `index.html` in a browser, or serve it locally:

```bash
npx serve .
```

## Limitations

- No backend or database — bookings and orders live only in the browser session
- No payment gateway
- No real user authentication (the saved-details feature is local convenience only, not a login)
- Menu and table data are hardcoded rather than pulled from a live source

## Future Scope

- Backend API + database to persist reservations and orders
- Online payments at checkout
- Customer accounts with booking history
- Admin/staff dashboard with real-time table and order updates

## AI Tools Used

Claude was used during development mainly for structuring the JavaScript logic (cart state, table-selection sync, validation) and UI refinements. ChatGPT was used for debugging specific issues along the way. All AI-assisted code was reviewed and adjusted rather than used as-is — the overall structure, content, and a good share of the implementation are my own.

## Author

**Khushi Purohit**
Register No. 2647132 · MCA 'A'
