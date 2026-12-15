-- RestoGo College Canteen — Sample Seed Data (₹2 platform fee, ₹5 packaging per item)
-- Run this in Supabase SQL Editor after running schema.sql.

insert into public.canteen_settings (id, canteen_name, accepting_orders, platform_fee)
values (1, 'RestoGo Canteen', true, 2)
on conflict (id) do update
set canteen_name = excluded.canteen_name,
    accepting_orders = excluded.accepting_orders,
    platform_fee = excluded.platform_fee,
    updated_at = now();

insert into public.menu_items (id, name, category, description, price, packaging_charge, is_available, image_url, prep_minutes)
values
  ('item-masala-dosa', 'Crispy Masala Dosa', 'Breakfast & Tiffin', 'Golden roasted dosa filled with spiced potato masala, served with fresh coconut chutney and hot sambar.', 65, 5, true, '/images/masala-dosa.jpg', 8),
  ('item-veg-biryani', 'Campus Veg Dum Biryani', 'Meals & Wraps', 'Fragrant basmati rice slow-cooked with vegetables, fried onions, and aromatic spices, served with cooling raita.', 110, 5, true, '/images/veg-biryani.jpg', 10),
  ('item-paneer-roll', 'Paneer Tikka Kathi Roll', 'Meals & Wraps', 'Char-grilled spiced paneer cubes wrapped in a flaky paratha with mint chutney and crunchy onions.', 90, 5, true, '/images/paneer-roll.jpg', 7),
  ('item-grilled-sandwich', 'Bombay Veg Cheese Grill', 'Quick Snacks', 'Triple-layer toasted sandwich packed with spiced potato, veggies, melted cheese, and green chutney.', 70, 5, true, '/images/grilled-sandwich.jpg', 6),
  ('item-samosa-plate', 'Punjabi Samosa Plate (2 pcs)', 'Quick Snacks', 'Two flaky golden samosas stuffed with spiced potatoes and peas, served with tamarind and mint chutneys.', 40, 5, true, '/images/samosa-plate.jpg', 4),
  ('item-masala-maggi', 'Cheesy Corn Masala Maggi', 'Quick Snacks', 'Hot street-style masala noodles loaded with sweet corn and melted cheese. Currently sold out for this slot.', 55, 5, false, '/images/masala-maggi.jpg', 6),
  ('item-cold-coffee', 'Thick Cold Coffee', 'Beverages', 'Rich, creamy café-style cold coffee blended with chilled milk and topped with cocoa dust.', 60, 5, true, '/images/cold-coffee.jpg', 4),
  ('item-filter-coffee', 'South Indian Filter Coffee', 'Beverages', 'Freshly brewed decoction mixed with frothy hot milk for a strong campus pick-me-up.', 30, 5, true, '/images/filter-coffee.jpg', 3)
on conflict (id) do update
set name = excluded.name,
    category = excluded.category,
    description = excluded.description,
    price = excluded.price,
    packaging_charge = excluded.packaging_charge,
    is_available = excluded.is_available,
    image_url = excluded.image_url,
    prep_minutes = excluded.prep_minutes,
    updated_at = now();

insert into public.orders (
  id, order_number, customer_name, customer_phone, dining_mode, items,
  subtotal, packaging_total, platform_fee, total,
  payment_method, payment_status, status, cancellation_seen_by_owner,
  created_at, updated_at
)
values
  (
    'ord-101', 'RG-101', 'Aarav Sharma', '9876543210', 'takeaway',
    '[{"itemId":"item-masala-dosa","name":"Crispy Masala Dosa","qty":1,"unitPrice":65,"packagingCharge":5},{"itemId":"item-filter-coffee","name":"South Indian Filter Coffee","qty":1,"unitPrice":30,"packagingCharge":5}]'::jsonb,
    95, 10, 2, 107,
    'cash_at_takeaway', 'unpaid_cash', 'new', false,
    now() - interval '3 minutes', now() - interval '3 minutes'
  ),
  (
    'ord-102', 'RG-102', 'Meera Nair', '9845011223', 'dine_in',
    '[{"itemId":"item-veg-biryani","name":"Campus Veg Dum Biryani","qty":1,"unitPrice":110,"packagingCharge":5},{"itemId":"item-cold-coffee","name":"Thick Cold Coffee","qty":1,"unitPrice":60,"packagingCharge":5}]'::jsonb,
    170, 0, 2, 172,
    'upi_sim', 'paid_simulated', 'confirmed', false,
    now() - interval '7 minutes', now() - interval '6 minutes'
  ),
  (
    'ord-103', 'RG-103', 'Rohan Kulkarni', '9900123456', 'takeaway',
    '[{"itemId":"item-paneer-roll","name":"Paneer Tikka Kathi Roll","qty":2,"unitPrice":90,"packagingCharge":5}]'::jsonb,
    180, 10, 2, 192,
    'card_sim', 'paid_simulated', 'confirmed', false,
    now() - interval '12 minutes', now() - interval '8 minutes'
  ),
  (
    'ord-104', 'RG-104', 'Diya Menon', '9741234567', 'takeaway',
    '[{"itemId":"item-grilled-sandwich","name":"Bombay Veg Cheese Grill","qty":1,"unitPrice":70,"packagingCharge":5},{"itemId":"item-samosa-plate","name":"Punjabi Samosa Plate (2 pcs)","qty":1,"unitPrice":40,"packagingCharge":5}]'::jsonb,
    110, 10, 2, 122,
    'cash_at_takeaway', 'unpaid_cash', 'ready', false,
    now() - interval '18 minutes', now() - interval '2 minutes'
  )
on conflict (id) do nothing;
