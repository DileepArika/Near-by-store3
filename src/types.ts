export type Category = string;

export type ArtworkKey =
  | 'butter'
  | 'biscuits'
  | 'coffee'
  | 'dishwash'
  | 'soap'
  | 'coconut_oil';

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  sellingPrice: number;
  mrp: number;
  rating: number;
  ratingCount: string;
  imageUrl?: string;
  artworkKey?: ArtworkKey;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'discount';

export interface DeliveryAddress {
  fullName: string;
  mobile: string;
  houseNo: string;
  street: string;
  landmark: string;
  city: string;
  pincode: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  mobile: string;
  email: string;
  password?: string;
  savedAddress?: DeliveryAddress;
}

export type DeliverySlot = 'morning' | 'evening';

export type PaymentMethod = 'cod' | 'upi' | 'card';

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  mrp: number;
  lineTotal: number;
}

export type OrderStatus =
  | 'Confirmed'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered';

export interface Order {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  customerEmail: string;
  deliveryAddress: DeliveryAddress;
  deliverySlot: DeliverySlot;
  deliverySlotLabel: string;
  paymentMethod: PaymentMethod;
  paymentDetailLabel: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalSavings: number;
  grandTotal: number;
  createdAt: string;
  status: OrderStatus;
}

export interface StorePaymentSettings {
  upiId: string;
  merchantName: string;
  updatedAt?: string;
}

export type AppView =
  | 'store'
  | 'checkout'
  | 'invoice'
  | 'orders'
  | 'admin-login'
  | 'admin';
