-- CampusBite College Canteen Prototype — Initial Seed Data
-- Run this after supabase/schema.sql in Supabase SQL Editor.

insert into public.canteen_settings (id, canteen_name, accepting_orders, platform_fee)
values (1, 'CampusBite Canteen', true, 1)
on conflict (id) do update set
  canteen_name = excluded.canteen_name,
  accepting_orders = excluded.accepting_orders,
  platform_fee = excluded.platform_fee,
  updated_at = now();

insert into public.menu_items (id, name, category, description, price, packaging_charge, is_available, image_url, prep_minutes)
values
  ('item-dosa', 'Crispy Masala Dosa', 'Breakfast & Tiffin', 'Golden roasted dosa filled with spiced potato masala, served with fresh coconut chutney and hot sambar.', 65, 10, true, '/images/masala-dosa.jpg', 8),
  ('item-biryani', 'Campus Veg Dum Biryani', 'Meals & Wraps', 'Fragrant basmati rice slow-cooked with vegetables, fried onions, and aromatic spices, served with cooling raita.', 110, 15, true, '/images/veg-biryani.jpg', 10),
  ('item-paneer-roll', 'Paneer Tikka Kathi Roll', 'Meals & Wraps', 'Char-grilled spiced paneer cubes wrapped in a flaky paratha with mint chutney and crunchy onions.', 90, 10, true, '/images/paneer-roll.jpg', 7),
  ('item-sandwich', 'Bombay Veg Cheese Grill', 'Quick Snacks', 'Crisp toasted triple-layer sandwich stuffed with spiced potato, fresh veggies, mint chutney, and melted cheese.', 70, 8, true, '/images/grilled-sandwich.jpg', 6),
  ('item-samosa', 'Punjabi Samosa Plate (2 pcs)', 'Quick Snacks', 'Hot flaky samosas stuffed with spiced potatoes and peas, paired with sweet tamarind and green mint chutney.', 40, 5, true, '/images/samosa-plate.jpg', 4),
  ('item-maggi', 'Cheesy Corn Masala Maggi', 'Quick Snacks', 'Steaming college-favorite masala noodles tossed with sweet corn, chopped veggies, and melted cheese.', 55, 8, false, '/images/masala-maggi.jpg', 6),
  ('item-cold-coffee', 'Thick Cold Coffee', 'Beverages', 'Chilled café-style blended coffee topped with creamy foam and a light dusting of cocoa.', 60, 10, true, '/images/cold-coffee.jpg', 4),
  ('item-filter-coffee', 'South Indian Filter Coffee', 'Beverages', 'Strong freshly brewed decoction whipped with hot frothed milk in a classic tumbler.', 30, 5, true, '/images/filter-coffee.jpg', 3)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  price = excluded.price,
  packaging_charge = excluded.packaging_charge,
  is_available = excluded.is_available,
  image_url = excluded.image_url,
  prep_minutes = excluded.prep_minutes,
  updated_at = now();

insert into public.orders (
  id, order_number, customer_name, dining_mode, items,
  subtotal, packaging_total, platform_fee, total,
  payment_method, payment_status, status, cancellation_seen_by_owner,
  created_at, updated_at
)
values
  (
    'ord-101', 'CB-101', 'Aarav Sharma', 'takeaway',
    '[{"itemId":"item-dosa","name":"Crispy Masala Dosa","qty":1,"unitPrice":65,"packagingCharge":10},{"itemId":"item-filter-coffee","name":"South Indian Filter Coffee","qty":1,"unitPrice":30,"packagingCharge":5}]'::jsonb,
    95, 15, 1, 111,
    'cash_at_takeaway', 'unpaid_cash', 'new', false,
    now() - interval '4 minutes', now() - interval '4 minutes'
  ),
  (
    'ord-102', 'CB-102', 'Meera Nair', 'dine_in',
    '[{"itemId":"item-biryani","name":"Campus Veg Dum Biryani","qty":1,"unitPrice":110,"packagingCharge":15},{"itemId":"item-cold-coffee","name":"Thick Cold Coffee","qty":1,"unitPrice":60,"packagingCharge":10}]'::jsonb,
    170, 0, 1, 171,
    'upi_sim', 'paid_simulated', 'confirmed', false,
    now() - interval '9 minutes', now() - interval '8 minutes'
  ),
  (
    'ord-103', 'CB-103', 'Rohan Kulkarni', 'takeaway',
    '[{"itemId":"item-paneer-roll","name":"Paneer Tikka Kathi Roll","qty":2,"unitPrice":90,"packagingCharge":10}]'::jsonb,
    180, 20, 1, 201,
    'card_sim', 'paid_simulated', 'preparing', false,
    now() - interval '15 minutes', now() - interval '11 minutes'
  ),
  (
    'ord-104', 'CB-104', 'Diya Menon', 'takeaway',
    '[{"itemId":"item-sandwich","name":"Bombay Veg Cheese Grill","qty":1,"unitPrice":70,"packagingCharge":8},{"itemId":"item-samosa","name":"Punjabi Samosa Plate (2 pcs)","qty":1,"unitPrice":40,"packagingCharge":5}]'::jsonb,
    110, 13, 1, 124,
    'cash_at_takeaway', 'unpaid_cash', 'ready', false,
    now() - interval '22 minutes', now() - interval '3 minutes'
  )
on conflict (id) do nothing;
