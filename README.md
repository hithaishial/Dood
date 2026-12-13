# RestoGo
A mobile-first college canteen ordering prototype with customer ordering, live order tracking, and a simple owner dashboard.

# Campus Canteen

A mobile-first web app prototype that helps students and faculty order from a busy college canteen without waiting in the counter queue. It includes a customer menu and ordering flow, plus a simple dashboard for the canteen owner to manage orders and menu availability.

> **Prototype status:** Online payments are simulated. This project does not process real payments or transfer money.

## Features

### Customer

- Browse menu items by category and search the menu.
- See unavailable items and avoid ordering them.
- Add items to a cart and change quantities.
- Choose dine-in or takeaway.
- See item prices, takeaway packaging charges, a ₹1 platform fee, and the total before ordering.
- Choose a demo payment option: UPI, card, or cash at takeaway.
- Track orders through:
  - Order confirmed
  - Getting prepared
  - Ready for collection
- Cancel an order before preparation starts.

### Canteen owner

- View new, preparing, and ready orders.
- Accept or decline new orders.
- Move orders through preparation and collection.
- Mark cash-at-takeaway orders as paid.
- Add and edit menu items, prices, and packaging charges.
- Mark items available or unavailable.
- Pause or resume incoming orders.
- See customer cancellations and a simple sales summary.

The owner interface is designed to use clear language and keep common actions within a few clicks.

## Design

- Customer interface: dark background with red accents and a bold, food-focused layout.
- Owner interface: white background with red accents and a clean, uncluttered dashboard.
- Responsive layout for mobile and desktop.

The design takes inspiration from familiar streaming and food-ordering apps without using their logos or copied assets.

## Prototype limitations

- UPI and card payments are simulated; no real payment information is collected.
- No bank-account integration or payment settlement is implemented.
- Demo access is not production authentication.
- Before using this with real customers, add and review production authentication, permissions, payment-provider integration, privacy practices, and operational procedures.

## Getting started

Add the project-specific installation and run instructions here once the framework and backend have been chosen.

For example:

1. Clone this repository.
2. Install dependencies.
3. Configure environment variables using the sample environment file.
4. Start the development server.

Do not commit real credentials, API keys, or database secrets.

## Deployment

Add the chosen hosting and backend setup here, including:

- Required environment-variable names (use placeholders, never secret values).
- Database setup and seed-data instructions.
- Build and deployment commands.
- How to verify customer ordering and owner order management.

## Project status

This project is being developed as a prototype for a college canteen. The first goal is to make ordering and order management easy to understand and use during busy periods.

## Contributing

Suggestions and bug reports are welcome. Please describe the steps to reproduce a bug and include screenshots when they help explain the issue.

## License

No license has been selected yet. Until a license is added, normal copyright rules apply.
