import { Order } from '../types';

export function buildSeedOrders(): Order[] {
  const now = new Date();

  // Order 1: Today (earlier today)
  const todayDate = new Date(now);
  todayDate.setHours(Math.max(8, now.getHours() - 2), 15, 0, 0);

  // Order 2: Earlier this month (if day 1, earlier today; otherwise 4 days ago)
  const thisMonthDate = new Date(now);
  if (now.getDate() > 4) {
    thisMonthDate.setDate(now.getDate() - 4);
  } else if (now.getDate() > 1) {
    thisMonthDate.setDate(1);
  }
  thisMonthDate.setHours(14, 40, 0, 0);

  // Order 3: Last month
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 18, 11, 20, 0);

  return [
    {
      id: 'ord_seed_838',
      invoiceNumber: 'INV-2026-838',
      customerId: 'cust_seed_1',
      customerName: 'Priya Nair',
      customerMobile: '9845011223',
      customerEmail: 'priya.nair@example.com',
      deliveryAddress: {
        fullName: 'Priya Nair',
        mobile: '9845011223',
        houseNo: 'Flat 204, Palm Grove',
        street: '12th Main, Indiranagar',
        landmark: 'Near Metro Station',
        city: 'Bengaluru',
        pincode: '560038',
      },
      deliverySlot: 'morning',
      deliverySlotLabel: '7:00 AM - 10:00 AM',
      paymentMethod: 'upi',
      paymentDetailLabel: 'UPI (priya@okicici)',
      items: [
        {
          productId: 'aashirvaad-atta-5kg',
          name: 'Aashirvaad Shudh Chakki Atta',
          brand: 'Aashirvaad',
          unit: '5 kg',
          quantity: 1,
          unitPrice: 235,
          mrp: 275,
          lineTotal: 235,
        },
        {
          productId: 'india-gate-basmati-5kg',
          name: 'India Gate Basmati Rice Classic',
          brand: 'India Gate',
          unit: '5 kg Bag',
          quantity: 1,
          unitPrice: 545,
          mrp: 650,
          lineTotal: 545,
        },
      ],
      subtotal: 780,
      deliveryFee: 0,
      totalSavings: 145,
      grandTotal: 780,
      createdAt: todayDate.toISOString(),
      status: 'Out for Delivery',
    },
    {
      id: 'ord_seed_836',
      invoiceNumber: 'INV-2026-836',
      customerId: 'cust_seed_2',
      customerName: 'Karthik Rao',
      customerMobile: '9900123456',
      customerEmail: 'karthik.rao@example.com',
      deliveryAddress: {
        fullName: 'Karthik Rao',
        mobile: '9900123456',
        houseNo: '18, 2nd Cross',
        street: 'HAL 2nd Stage',
        landmark: 'Opposite BDA Complex',
        city: 'Bengaluru',
        pincode: '560008',
      },
      deliverySlot: 'evening',
      deliverySlotLabel: '3:00 PM - 6:00 PM',
      paymentMethod: 'cod',
      paymentDetailLabel: 'Cash on Delivery (COD)',
      items: [
        {
          productId: 'surf-excel-matic-2kg',
          name: 'Surf Excel Matic Top Load Detergent',
          brand: 'Surf Excel',
          unit: '2 kg Pouch',
          quantity: 2,
          unitPrice: 419,
          mrp: 510,
          lineTotal: 838,
        },
        {
          productId: 'tata-tea-gold-500g',
          name: 'Tata Tea Gold Assam Leaf Tea',
          brand: 'Tata Tea',
          unit: '500 g',
          quantity: 1,
          unitPrice: 275,
          mrp: 320,
          lineTotal: 275,
        },
      ],
      subtotal: 1113,
      deliveryFee: 0,
      totalSavings: 227,
      grandTotal: 1113,
      createdAt: thisMonthDate.toISOString(),
      status: 'Delivered',
    },
    {
      id: 'ord_seed_819',
      invoiceNumber: 'INV-2026-819',
      customerId: 'cust_seed_3',
      customerName: 'Meera Krishnan',
      customerMobile: '9886776655',
      customerEmail: 'meera.k@example.com',
      deliveryAddress: {
        fullName: 'Meera Krishnan',
        mobile: '9886776655',
        houseNo: 'No. 42, Lotus Villa',
        street: '80 Feet Road, Koramangala',
        landmark: 'Near Sony Signal',
        city: 'Bengaluru',
        pincode: '560034',
      },
      deliverySlot: 'morning',
      deliverySlotLabel: '7:00 AM - 10:00 AM',
      paymentMethod: 'card',
      paymentDetailLabel: 'Card ending in 4821',
      items: [
        {
          productId: 'bru-instant-coffee-200g',
          name: 'Bru Instant Coffee Rich Blend',
          brand: 'Bru',
          unit: '200 g Pouch',
          quantity: 1,
          unitPrice: 315,
          mrp: 375,
          lineTotal: 315,
        },
        {
          productId: 'amul-butter-500g',
          name: 'Amul Pasteurised Salted Butter',
          brand: 'Amul',
          unit: '500 g Carton',
          quantity: 1,
          unitPrice: 268,
          mrp: 285,
          lineTotal: 268,
        },
        {
          productId: 'dove-cream-bar-4x100g',
          name: 'Dove Cream Beauty Bathing Bar',
          brand: 'Dove',
          unit: 'Pack of 4 (400 g)',
          quantity: 1,
          unitPrice: 239,
          mrp: 290,
          lineTotal: 239,
        },
      ],
      subtotal: 822,
      deliveryFee: 0,
      totalSavings: 128,
      grandTotal: 822,
      createdAt: lastMonthDate.toISOString(),
      status: 'Delivered',
    },
  ];
}
