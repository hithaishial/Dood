// Shared initial seed data for local fallback and owner-triggered demo reset.

const PLATFORM_FEE = 1;

function getInitialSettings() {
  return {
    id: 1,
    canteen_name: 'CampusBite Canteen',
    accepting_orders: true,
    platform_fee: PLATFORM_FEE,
    updated_at: new Date().toISOString()
  };
}

function getInitialMenu() {
  const now = new Date().toISOString();
  return [
    {
      id: 'item-dosa',
      name: 'Crispy Masala Dosa',
      category: 'Breakfast & Tiffin',
      description: 'Golden roasted dosa filled with spiced potato masala, served with fresh coconut chutney and hot sambar.',
      price: 65,
      packaging_charge: 10,
      is_available: true,
      image_url: '/images/masala-dosa.jpg',
      prep_minutes: 8,
      updated_at: now
    },
    {
      id: 'item-biryani',
      name: 'Campus Veg Dum Biryani',
      category: 'Meals & Wraps',
      description: 'Fragrant basmati rice slow-cooked with vegetables, fried onions, and aromatic spices, served with cooling raita.',
      price: 110,
      packaging_charge: 15,
      is_available: true,
      image_url: '/images/veg-biryani.jpg',
      prep_minutes: 10,
      updated_at: now
    },
    {
      id: 'item-paneer-roll',
      name: 'Paneer Tikka Kathi Roll',
      category: 'Meals & Wraps',
      description: 'Char-grilled spiced paneer cubes wrapped in a flaky paratha with mint chutney and crunchy onions.',
      price: 90,
      packaging_charge: 10,
      is_available: true,
      image_url: '/images/paneer-roll.jpg',
      prep_minutes: 7,
      updated_at: now
    },
    {
      id: 'item-sandwich',
      name: 'Bombay Veg Cheese Grill',
      category: 'Quick Snacks',
      description: 'Crisp toasted triple-layer sandwich stuffed with spiced potato, fresh veggies, mint chutney, and melted cheese.',
      price: 70,
      packaging_charge: 8,
      is_available: true,
      image_url: '/images/grilled-sandwich.jpg',
      prep_minutes: 6,
      updated_at: now
    },
    {
      id: 'item-samosa',
      name: 'Punjabi Samosa Plate (2 pcs)',
      category: 'Quick Snacks',
      description: 'Hot flaky samosas stuffed with spiced potatoes and peas, paired with sweet tamarind and green mint chutney.',
      price: 40,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/samosa-plate.jpg',
      prep_minutes: 4,
      updated_at: now
    },
    {
      id: 'item-maggi',
      name: 'Cheesy Corn Masala Maggi',
      category: 'Quick Snacks',
      description: 'Steaming college-favorite masala noodles tossed with sweet corn, chopped veggies, and melted cheese.',
      price: 55,
      packaging_charge: 8,
      is_available: false,
      image_url: '/images/masala-maggi.jpg',
      prep_minutes: 6,
      updated_at: now
    },
    {
      id: 'item-cold-coffee',
      name: 'Thick Cold Coffee',
      category: 'Beverages',
      description: 'Chilled cafe-style blended coffee topped with creamy foam and a light dusting of cocoa.',
      price: 60,
      packaging_charge: 10,
      is_available: true,
      image_url: '/images/cold-coffee.jpg',
      prep_minutes: 4,
      updated_at: now
    },
    {
      id: 'item-filter-coffee',
      name: 'South Indian Filter Coffee',
      category: 'Beverages',
      description: 'Strong freshly brewed decoction whipped with hot frothed milk in a classic tumbler.',
      price: 30,
      packaging_charge: 5,
      is_available: true,
      image_url: '/images/filter-coffee.jpg',
      prep_minutes: 3,
      updated_at: now
    }
  ];
}

function getInitialOrders() {
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();
  return [
    {
      id: 'ord-101',
      order_number: 'CB-101',
      customer_name: 'Aarav Sharma',
      dining_mode: 'takeaway',
      items: [
        { itemId: 'item-dosa', name: 'Crispy Masala Dosa', qty: 1, unitPrice: 65, packagingCharge: 10 },
        { itemId: 'item-filter-coffee', name: 'South Indian Filter Coffee', qty: 1, unitPrice: 30, packagingCharge: 5 }
      ],
      subtotal: 95,
      packaging_total: 15,
      platform_fee: PLATFORM_FEE,
      total: 111,
      payment_method: 'cash_at_takeaway',
      payment_status: 'unpaid_cash',
      status: 'new',
      cancellation_seen_by_owner: false,
      created_at: minsAgo(4),
      updated_at: minsAgo(4)
    },
    {
      id: 'ord-102',
      order_number: 'CB-102',
      customer_name: 'Meera Nair',
      dining_mode: 'dine_in',
      items: [
        { itemId: 'item-biryani', name: 'Campus Veg Dum Biryani', qty: 1, unitPrice: 110, packagingCharge: 15 },
        { itemId: 'item-cold-coffee', name: 'Thick Cold Coffee', qty: 1, unitPrice: 60, packagingCharge: 10 }
      ],
      subtotal: 170,
      packaging_total: 0,
      platform_fee: PLATFORM_FEE,
      total: 171,
      payment_method: 'upi_sim',
      payment_status: 'paid_simulated',
      status: 'confirmed',
      cancellation_seen_by_owner: false,
      created_at: minsAgo(9),
      updated_at: minsAgo(8)
    },
    {
      id: 'ord-103',
      order_number: 'CB-103',
      customer_name: 'Rohan Kulkarni',
      dining_mode: 'takeaway',
      items: [
        { itemId: 'item-paneer-roll', name: 'Paneer Tikka Kathi Roll', qty: 2, unitPrice: 90, packagingCharge: 10 }
      ],
      subtotal: 180,
      packaging_total: 20,
      platform_fee: PLATFORM_FEE,
      total: 201,
      payment_method: 'card_sim',
      payment_status: 'paid_simulated',
      status: 'preparing',
      cancellation_seen_by_owner: false,
      created_at: minsAgo(15),
      updated_at: minsAgo(11)
    },
    {
      id: 'ord-104',
      order_number: 'CB-104',
      customer_name: 'Diya Menon',
      dining_mode: 'takeaway',
      items: [
        { itemId: 'item-sandwich', name: 'Bombay Veg Cheese Grill', qty: 1, unitPrice: 70, packagingCharge: 8 },
        { itemId: 'item-samosa', name: 'Punjabi Samosa Plate (2 pcs)', qty: 1, unitPrice: 40, packagingCharge: 5 }
      ],
      subtotal: 110,
      packaging_total: 13,
      platform_fee: PLATFORM_FEE,
      total: 124,
      payment_method: 'cash_at_takeaway',
      payment_status: 'unpaid_cash',
      status: 'ready',
      cancellation_seen_by_owner: false,
      created_at: minsAgo(22),
      updated_at: minsAgo(3)
    }
  ];
}

module.exports = {
  PLATFORM_FEE,
  getInitialSettings,
  getInitialMenu,
  getInitialOrders
};
