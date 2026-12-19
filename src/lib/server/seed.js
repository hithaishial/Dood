// Server-only starter menu and sample orders for Dood (₹2 platform fee, ₹5 takeaway packaging per item).

export function createSeedData() {
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();

  const settings = {
    id: 1,
    canteen_name: 'Dood',
    accepting_orders: true,
    canteen_status: 'open',
    platform_fee: 2,
    updated_at: minsAgo(30)
  };

  const menu = [
    {
      id: 'item-masala-dosa',
      name: 'Crispy Masala Dosa',
      category: 'Breakfast & Tiffin',
      description: 'Golden roasted dosa filled with spiced potato masala, served with fresh coconut chutney and hot sambar.',
      price: 65,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/masala-dosa.jpg',
      prep_minutes: 8,
      updated_at: minsAgo(60)
    },
    {
      id: 'item-veg-biryani',
      name: 'Campus Veg Dum Biryani',
      category: 'Meals & Wraps',
      description: 'Fragrant basmati rice slow-cooked with vegetables, fried onions, and aromatic spices, served with cooling raita.',
      price: 110,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/veg-biryani.jpg',
      prep_minutes: 10,
      updated_at: minsAgo(60)
    },
    {
      id: 'item-paneer-roll',
      name: 'Paneer Tikka Kathi Roll',
      category: 'Meals & Wraps',
      description: 'Char-grilled spiced paneer cubes wrapped in a flaky paratha with mint chutney and crunchy onions.',
      price: 90,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/paneer-roll.jpg',
      prep_minutes: 7,
      updated_at: minsAgo(60)
    },
    {
      id: 'item-grilled-sandwich',
      name: 'Bombay Veg Cheese Grill',
      category: 'Quick Snacks',
      description: 'Triple-layer toasted sandwich packed with spiced potato, veggies, melted cheese, and green chutney.',
      price: 70,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/grilled-sandwich.jpg',
      prep_minutes: 6,
      updated_at: minsAgo(60)
    },
    {
      id: 'item-samosa-plate',
      name: 'Punjabi Samosa Plate (2 pcs)',
      category: 'Quick Snacks',
      description: 'Two flaky golden samosas stuffed with spiced potatoes and peas, served with tamarind and mint chutneys.',
      price: 40,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/samosa-plate.jpg',
      prep_minutes: 4,
      updated_at: minsAgo(60)
    },
    {
      id: 'item-masala-maggi',
      name: 'Cheesy Corn Masala Maggi',
      category: 'Quick Snacks',
      description: 'Hot street-style masala noodles loaded with sweet corn and melted cheese. Currently sold out for this slot.',
      price: 55,
      packaging_charge: 5,
      is_available: false,
      image_url: '/images/masala-maggi.jpg',
      prep_minutes: 6,
      updated_at: minsAgo(60)
    },
    {
      id: 'item-cold-coffee',
      name: 'Thick Cold Coffee',
      category: 'Beverages',
      description: 'Rich, creamy café-style cold coffee blended with chilled milk and topped with cocoa dust.',
      price: 60,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/cold-coffee.jpg',
      prep_minutes: 4,
      updated_at: minsAgo(60)
    },
    {
      id: 'item-filter-coffee',
      name: 'South Indian Filter Coffee',
      category: 'Beverages',
      description: 'Freshly brewed decoction mixed with frothy hot milk for a strong campus pick-me-up.',
      price: 30,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/filter-coffee.jpg',
      prep_minutes: 3,
      updated_at: minsAgo(60)
    }
  ];

  const orders = [
    {
      id: 'ord-101',
      order_number: 'RG-101',
      customer_id: null,
      customer_name: 'Aarav Sharma',
      customer_phone: '9876543210',
      dining_mode: 'takeaway',
      items: [
        { itemId: 'item-masala-dosa', name: 'Crispy Masala Dosa', qty: 1, unitPrice: 65, packagingCharge: 5 },
        { itemId: 'item-filter-coffee', name: 'South Indian Filter Coffee', qty: 1, unitPrice: 30, packagingCharge: 5 }
      ],
      subtotal: 95,
      packaging_total: 10,
      platform_fee: 2,
      total: 107,
      payment_method: 'cash_at_takeaway',
      payment_status: 'unpaid_cash',
      status: 'new',
      client_request_id: null,
      cancelled_at: null,
      cancellation_seen_by_owner: false,
      created_at: minsAgo(3),
      accepted_at: null,
      ready_at: null,
      cash_collected_at: null,
      updated_at: minsAgo(3)
    },
    {
      id: 'ord-102',
      order_number: 'RG-102',
      customer_id: null,
      customer_name: 'Meera Nair',
      customer_phone: '9845011223',
      dining_mode: 'dine_in',
      items: [
        { itemId: 'item-veg-biryani', name: 'Campus Veg Dum Biryani', qty: 1, unitPrice: 110, packagingCharge: 5 },
        { itemId: 'item-cold-coffee', name: 'Thick Cold Coffee', qty: 1, unitPrice: 60, packagingCharge: 5 }
      ],
      subtotal: 170,
      packaging_total: 0,
      platform_fee: 2,
      total: 172,
      payment_method: 'upi_sim',
      payment_status: 'paid_simulated',
      status: 'confirmed',
      client_request_id: null,
      cancelled_at: null,
      cancellation_seen_by_owner: false,
      created_at: minsAgo(7),
      accepted_at: minsAgo(6),
      ready_at: null,
      cash_collected_at: null,
      updated_at: minsAgo(6)
    },
    {
      id: 'ord-103',
      order_number: 'RG-103',
      customer_id: null,
      customer_name: 'Rohan Kulkarni',
      customer_phone: '9900123456',
      dining_mode: 'takeaway',
      items: [
        { itemId: 'item-paneer-roll', name: 'Paneer Tikka Kathi Roll', qty: 2, unitPrice: 90, packagingCharge: 5 }
      ],
      subtotal: 180,
      packaging_total: 10,
      platform_fee: 2,
      total: 192,
      payment_method: 'card_sim',
      payment_status: 'paid_simulated',
      status: 'confirmed',
      client_request_id: null,
      cancelled_at: null,
      cancellation_seen_by_owner: false,
      created_at: minsAgo(12),
      accepted_at: minsAgo(8),
      ready_at: null,
      cash_collected_at: null,
      updated_at: minsAgo(8)
    },
    {
      id: 'ord-104',
      order_number: 'RG-104',
      customer_id: null,
      customer_name: 'Diya Menon',
      customer_phone: '9741234567',
      dining_mode: 'takeaway',
      items: [
        { itemId: 'item-grilled-sandwich', name: 'Bombay Veg Cheese Grill', qty: 1, unitPrice: 70, packagingCharge: 5 },
        { itemId: 'item-samosa-plate', name: 'Punjabi Samosa Plate (2 pcs)', qty: 1, unitPrice: 40, packagingCharge: 5 }
      ],
      subtotal: 110,
      packaging_total: 10,
      platform_fee: 2,
      total: 122,
      payment_method: 'cash_at_takeaway',
      payment_status: 'unpaid_cash',
      status: 'ready',
      client_request_id: null,
      cancelled_at: null,
      cancellation_seen_by_owner: false,
      created_at: minsAgo(18),
      accepted_at: minsAgo(14),
      ready_at: minsAgo(2),
      cash_collected_at: null,
      updated_at: minsAgo(2)
    }
  ];

  const customers = [];

  return { settings, menu, orders, customers };
}
