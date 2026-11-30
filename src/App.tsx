/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { PackageSearch, Truck } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLogin } from './components/AdminLogin';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CategoryBar } from './components/CategoryBar';
import { CheckoutPage } from './components/CheckoutPage';
import { Header } from './components/Header';
import { InvoiceView } from './components/InvoiceView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OrdersView } from './components/OrdersView';
import { ProductCard } from './components/ProductCard';
import { ToastBanner, ToastMessage } from './components/ToastBanner';
import {
  DEFAULT_CATEGORIES,
  PRODUCTS as DEFAULT_PRODUCTS,
  getDiscountPercent,
} from './data/products';
import { buildSeedOrders } from './data/seedOrders';
import {
  OperationType,
  auth,
  db,
  formatFirebaseError,
  isDesignatedAdminEmail,
  isFirebaseConfigured,
  testFirestoreConnection,
} from './firebase';
import {
  AppView,
  CartItem,
  Category,
  CustomerProfile,
  DeliveryAddress,
  DeliverySlot,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  SortOption,
  StorePaymentSettings,
} from './types';
import {
  STORAGE_KEYS,
  safeReadInitialCollection,
  safeWriteStorage,
} from './utils/storage';

const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 25;

type PendingAuthAction =
  | { type: 'checkout' }
  | { type: 'buyNow'; product: Product }
  | null;

function isValidCartItem(item: unknown): item is CartItem {
  return Boolean(
    item &&
      typeof item === 'object' &&
      (item as CartItem).product &&
      typeof (item as CartItem).product.id === 'string' &&
      typeof (item as CartItem).quantity === 'number' &&
      (item as CartItem).quantity > 0
  );
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function slugifyId(text: string): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || `cat_${Date.now()}`;
}

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category>('All Items');
  const [sortBy, setSortBy] = useState<SortOption>('relevance');

  // Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<CustomerProfile | null>(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  // Live Firestore collections
  const [firestoreCategories, setFirestoreCategories] = useState<string[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [storePaymentSettings, setStorePaymentSettings] =
    useState<StorePaymentSettings | null>(null);

  // Active shopping cart persisted locally per browser
  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadInitialCollection<CartItem>(STORAGE_KEYS.CART, () => [], isValidCartItem)
  );

  const [currentView, setCurrentView] = useState<AppView>('store');
  const [activeInvoice, setActiveInvoice] = useState<Order | null>(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authContextMessage, setAuthContextMessage] = useState<string | null>(null);
  const [pendingAuthAction, setPendingAuthAction] = useState<PendingAuthAction>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (type: ToastMessage['type'], text: string) => {
      setToast({ id: Date.now(), type, text });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist active cart locally
  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.CART, cart);
  }, [cart]);

  // Startup Firestore connection validation
  useEffect(() => {
    testFirestoreConnection().then((res) => {
      if (!res.ok && res.message) {
        showToast('error', res.message);
      }
    });
  }, [showToast]);

  // Persistent Firebase Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);

      if (!user) {
        setCurrentUser(null);
        setIsAdminLoggedIn(false);
        setOrders([]);
        setAuthReady(true);
        setCurrentView((prev) =>
          prev === 'admin' || prev === 'checkout' || prev === 'orders'
            ? 'store'
            : prev
        );
        return;
      }

      const adminStatus = isDesignatedAdminEmail(user.email);
      setIsAdminLoggedIn(adminStatus);

      const fallbackMobile = user.phoneNumber
        ? user.phoneNumber.replace(/^\+91/, '').replace(/\D/g, '').slice(-10)
        : '';

      let profile: CustomerProfile = {
        id: user.uid,
        name:
          user.displayName ||
          (user.email ? user.email.split('@')[0] : '') ||
          (fallbackMobile ? `Customer (${fallbackMobile.slice(-4)})` : 'Store Customer'),
        mobile: fallbackMobile,
        email: user.email || '',
      };

      try {
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        if (userSnap.exists()) {
          const data = userSnap.data();
          profile = {
            id: user.uid,
            name: typeof data.name === 'string' && data.name ? data.name : profile.name,
            mobile:
              typeof data.mobile === 'string' && data.mobile
                ? data.mobile
                : profile.mobile,
            email:
              typeof data.email === 'string' && data.email
                ? data.email
                : profile.email,
            savedAddress: data.savedAddress as DeliveryAddress | undefined,
          };
        }
      } catch (err) {
        console.warn('Could not load Firestore user profile:', err);
      }

      setCurrentUser(profile);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore listener for Categories
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setCategoriesLoaded(true);
      return;
    }

    const q = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const names = snapshot.docs
          .map((d) => d.data().name)
          .filter((name): name is string => typeof name === 'string' && name.length > 0);
        setFirestoreCategories(names);
        setCategoriesLoaded(true);
      },
      (err) => {
        console.error('Categories onSnapshot error:', OperationType.LIST, err);
        setCategoriesLoaded(true);
        showToast('error', formatFirebaseError(err));
      }
    );

    return () => unsubscribe();
  }, [showToast]);

  // Real-time Firestore listener for Products
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setProductsLoaded(true);
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const items: Product[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            brand: String(data.brand || 'Near by Store'),
            category: String(data.category || 'Groceries & Staples'),
            unit: String(data.unit || ''),
            sellingPrice: Number(data.sellingPrice || 0),
            mrp: Number(data.mrp || 0),
            rating: Number(data.rating || 4.7),
            ratingCount: String(data.ratingCount || '100'),
            imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
            artworkKey: data.artworkKey as Product['artworkKey'],
          };
        });
        setFirestoreProducts(items);
        setProductsLoaded(true);
      },
      (err) => {
        console.error('Products onSnapshot error:', OperationType.LIST, err);
        setProductsLoaded(true);
        showToast('error', formatFirebaseError(err));
      }
    );

    return () => unsubscribe();
  }, [showToast]);

  // Real-time Firestore listener for Store UPI / Payment Settings
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const unsubscribe = onSnapshot(
      doc(db, 'storeSettings', 'payment'),
      (snap) => {
        if (!snap.exists()) {
          setStorePaymentSettings(null);
          return;
        }
        const data = snap.data();
        if (typeof data.upiId === 'string' && data.upiId.trim()) {
          setStorePaymentSettings({
            upiId: data.upiId.trim(),
            merchantName:
              typeof data.merchantName === 'string' && data.merchantName.trim()
                ? data.merchantName.trim()
                : 'Near by Store',
            updatedAt: data.updatedAt ? timestampToIso(data.updatedAt) : undefined,
          });
        } else {
          setStorePaymentSettings(null);
        }
      },
      (err) => {
        console.warn('Store payment settings listener error:', OperationType.GET, err);
      }
    );

    return () => unsubscribe();
  }, []);

  // Real-time Firestore listener for Orders (scoped by role)
  useEffect(() => {
    if (!authReady || !firebaseUser || !isFirebaseConfigured) {
      setOrders([]);
      return;
    }

    const ordersQuery = isAdminLoggedIn
      ? collection(db, 'orders')
      : query(
          collection(db, 'orders'),
          where('customerId', '==', firebaseUser.uid)
        );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const loaded: Order[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              invoiceNumber: String(data.invoiceNumber || d.id),
              customerId: String(data.customerId || ''),
              customerName: String(data.customerName || ''),
              customerMobile: String(data.customerMobile || ''),
              customerEmail: String(data.customerEmail || ''),
              deliveryAddress: data.deliveryAddress as DeliveryAddress,
              deliverySlot: (data.deliverySlot === 'evening'
                ? 'evening'
                : 'morning') as DeliverySlot,
              deliverySlotLabel: String(data.deliverySlotLabel || ''),
              paymentMethod: (data.paymentMethod || 'cod') as PaymentMethod,
              paymentDetailLabel: String(data.paymentDetailLabel || ''),
              items: Array.isArray(data.items) ? data.items : [],
              subtotal: Number(data.subtotal || 0),
              deliveryFee: Number(data.deliveryFee || 0),
              totalSavings: Number(data.totalSavings || 0),
              grandTotal: Number(data.grandTotal || 0),
              createdAt: timestampToIso(data.createdAt),
              status: (data.status || 'Confirmed') as OrderStatus,
            };
          })
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );

        setOrders(loaded);
      },
      (err) => {
        console.error('Orders onSnapshot error:', OperationType.LIST, err);
        showToast('error', formatFirebaseError(err));
      }
    );

    return () => unsubscribe();
  }, [authReady, firebaseUser, isAdminLoggedIn, showToast]);

  // Effective storefront categories & products (falls back to default seed view if Firestore is not yet seeded)
  const isFirestoreCatalogEmpty = productsLoaded && firestoreProducts.length === 0;

  const categories = useMemo(() => {
    if (categoriesLoaded && firestoreCategories.length > 0) {
      return ['All Items', ...firestoreCategories];
    }
    return DEFAULT_CATEGORIES;
  }, [categoriesLoaded, firestoreCategories]);

  const products = useMemo(() => {
    if (productsLoaded && firestoreProducts.length > 0) {
      return firestoreProducts;
    }
    return DEFAULT_PRODUCTS;
  }, [productsLoaded, firestoreProducts]);

  // Keep selectedCategory valid if categories list updates
  useEffect(() => {
    if (!categories.includes(selectedCategory)) {
      setSelectedCategory('All Items');
    }
  }, [categories, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      'All Items': products.length,
    };
    for (const cat of categories) {
      if (cat !== 'All Items') {
        counts[cat] = 0;
      }
    }
    for (const product of products) {
      counts[product.category] = (counts[product.category] || 0) + 1;
    }
    return counts;
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    const queryText = searchQuery.trim().toLowerCase();

    const matched = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All Items' || product.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!queryText) return true;

      return (
        product.name.toLowerCase().includes(queryText) ||
        product.brand.toLowerCase().includes(queryText) ||
        product.category.toLowerCase().includes(queryText) ||
        product.unit.toLowerCase().includes(queryText)
      );
    });

    if (sortBy === 'price-asc') {
      return [...matched].sort((a, b) => a.sellingPrice - b.sellingPrice);
    }
    if (sortBy === 'price-desc') {
      return [...matched].sort((a, b) => b.sellingPrice - a.sellingPrice);
    }
    if (sortBy === 'discount') {
      return [...matched].sort(
        (a, b) =>
          getDiscountPercent(b.mrp, b.sellingPrice) -
          getDiscountPercent(a.mrp, a.sellingPrice)
      );
    }

    return matched;
  }, [products, searchQuery, selectedCategory, sortBy]);

  const cartQuantityById = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.product.id] = item.quantity;
    }
    return map;
  }, [cart]);

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const customerOrders = useMemo(() => {
    if (!currentUser) return [];
    return orders.filter((order) => order.customerId === currentUser.id);
  }, [orders, currentUser]);

  const ensureProductInCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) return prev;
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleBuyNow = (product: Product) => {
    if (!firebaseUser) {
      ensureProductInCart(product);
      setPendingAuthAction({ type: 'buyNow', product });
      setAuthContextMessage(
        'Please log in to continue with Buy Now and book your delivery slot.'
      );
      setIsAuthModalOpen(true);
      return;
    }
    ensureProductInCart(product);
    setIsCartOpen(true);
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    if (!firebaseUser) {
      setPendingAuthAction({ type: 'checkout' });
      setAuthContextMessage(
        'Please log in first to confirm your delivery address, slot, and payment.'
      );
      setIsAuthModalOpen(true);
      return;
    }
    setCurrentView('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthComplete = () => {
    setIsAuthModalOpen(false);
    setAuthContextMessage(null);

    if (pendingAuthAction?.type === 'checkout') {
      setPendingAuthAction(null);
      setCurrentView('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (pendingAuthAction?.type === 'buyNow') {
      ensureProductInCart(pendingAuthAction.product);
      setPendingAuthAction(null);
      setCurrentView('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setPendingAuthAction(null);
      setCurrentView('store');
      showToast('info', 'Signed out successfully.');
    } catch (err) {
      showToast('error', formatFirebaseError(err));
    }
  };

  const handleSaveAddress = async (address: DeliveryAddress) => {
    if (!firebaseUser || !currentUser) return;
    const updatedUser: CustomerProfile = {
      ...currentUser,
      name: address.fullName,
      mobile: address.mobile,
      savedAddress: address,
    };
    setCurrentUser(updatedUser);

    try {
      await setDoc(
        doc(db, 'users', firebaseUser.uid),
        {
          uid: firebaseUser.uid,
          name: address.fullName,
          mobile: address.mobile,
          email: currentUser.email || '',
          savedAddress: address,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.error('Save address error:', OperationType.WRITE, err);
    }
  };

  const handlePlaceOrder = async ({
    address,
    slot,
    paymentMethod,
    paymentDetailLabel,
  }: {
    address: DeliveryAddress;
    slot: DeliverySlot;
    paymentMethod: PaymentMethod;
    paymentDetailLabel: string;
  }): Promise<Order | null> => {
    if (!firebaseUser) {
      showToast('error', 'Please sign in before placing your order.');
      return null;
    }

    const subtotal = cart.reduce(
      (sum, item) => sum + item.product.sellingPrice * item.quantity,
      0
    );
    const totalMrp = cart.reduce(
      (sum, item) => sum + item.product.mrp * item.quantity,
      0
    );
    const totalSavings = Math.max(0, totalMrp - subtotal);
    const deliveryFee =
      subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : DELIVERY_FEE;
    const grandTotal = subtotal + deliveryFee;

    const orderId = `ord_${Date.now()}`;
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const invoiceNumber = `INV-2026-${String(Date.now()).slice(-3)}${randomSuffix}`;

    const orderItems = cart.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      unit: product.unit,
      quantity,
      unitPrice: product.sellingPrice,
      mrp: product.mrp,
      lineTotal: product.sellingPrice * quantity,
    }));

    const deliverySlotLabel =
      slot === 'morning' ? '7:00 AM - 10:00 AM' : '3:00 PM - 6:00 PM';

    const firestorePayload = {
      id: orderId,
      invoiceNumber,
      customerId: firebaseUser.uid,
      customerName: address.fullName,
      customerMobile: address.mobile,
      customerEmail: currentUser?.email || firebaseUser.email || '',
      deliveryAddress: address,
      deliverySlot: slot,
      deliverySlotLabel,
      paymentMethod,
      paymentDetailLabel,
      items: orderItems,
      subtotal,
      deliveryFee,
      totalSavings,
      grandTotal,
      status: 'Confirmed' as OrderStatus,
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'orders', orderId), firestorePayload);

      const confirmedOrder: Order = {
        ...firestorePayload,
        createdAt: new Date().toISOString(),
      };

      setCart([]);
      setActiveInvoice(confirmedOrder);
      setCurrentView('invoice');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('success', `Order #${invoiceNumber} placed successfully.`);
      return confirmedOrder;
    } catch (err) {
      console.error('Place order error:', OperationType.CREATE, err);
      showToast('error', formatFirebaseError(err));
      throw err;
    }
  };

  // Admin Handlers (Cloud Firestore live mutations)
  const handleOpenAdminPortal = () => {
    setCurrentView(isAdminLoggedIn ? 'admin' : 'admin-login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLoginSuccess = () => {
    setIsAdminLoggedIn(true);
    setCurrentView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLogout = async () => {
    try {
      await signOut(auth);
      setIsAdminLoggedIn(false);
      setCurrentView('store');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('info', 'Admin signed out.');
    } catch (err) {
      showToast('error', formatFirebaseError(err));
    }
  };

  const handleAddCategory = async (
    rawName: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const clean = rawName.trim();
    if (clean.length < 2) {
      return { ok: false, error: 'Please enter a valid category name.' };
    }
    const exists = categories.some(
      (cat) => cat.toLowerCase() === clean.toLowerCase()
    );
    if (exists) {
      return { ok: false, error: `Category "${clean}" already exists.` };
    }

    try {
      // Ensure default categories exist in Firestore first if seeding on the fly
      if (firestoreCategories.length === 0) {
        const batch = writeBatch(db);
        DEFAULT_CATEGORIES.filter((c) => c !== 'All Items').forEach((name, idx) => {
          const catId = slugifyId(name);
          batch.set(doc(db, 'categories', catId), {
            id: catId,
            name,
            sortOrder: idx + 1,
            createdAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }

      const newId = slugifyId(clean);
      await setDoc(doc(db, 'categories', newId), {
        id: newId,
        name: clean,
        sortOrder: categories.length + 1,
        createdAt: serverTimestamp(),
      });
      showToast('success', `Category "${clean}" added to Firestore.`);
      return { ok: true };
    } catch (err) {
      const msg = formatFirebaseError(err);
      showToast('error', msg);
      return { ok: false, error: msg };
    }
  };

  const handleSaveProduct = async (
    productData: Omit<Product, 'id' | 'rating' | 'ratingCount'> & { id?: string }
  ) => {
    try {
      if (productData.id) {
        const existing = products.find((p) => p.id === productData.id);
        const docRef = doc(db, 'products', productData.id);
        const existsInDb = firestoreProducts.some((p) => p.id === productData.id);

        if (!existsInDb && existing) {
          await setDoc(docRef, {
            id: existing.id,
            name: productData.name,
            brand: productData.brand,
            category: productData.category,
            unit: productData.unit,
            sellingPrice: productData.sellingPrice,
            mrp: productData.mrp,
            rating: existing.rating,
            ratingCount: existing.ratingCount,
            ...(productData.imageUrl ? { imageUrl: productData.imageUrl } : {}),
            ...(productData.artworkKey ? { artworkKey: productData.artworkKey } : {}),
            createdAt: serverTimestamp(),
          });
        } else {
          const updatePayload: Record<string, unknown> = {
            name: productData.name,
            brand: productData.brand,
            category: productData.category,
            unit: productData.unit,
            sellingPrice: productData.sellingPrice,
            mrp: productData.mrp,
            updatedAt: serverTimestamp(),
          };
          if (productData.imageUrl) {
            updatePayload.imageUrl = productData.imageUrl;
          } else if (existing?.imageUrl) {
            updatePayload.imageUrl = deleteField();
          }
          if (productData.artworkKey) {
            updatePayload.artworkKey = productData.artworkKey;
          }
          await updateDoc(docRef, updatePayload);
        }

        showToast('success', `Updated "${productData.name}" in Firestore.`);
        return;
      }

      const newId = `prod_${Date.now()}`;
      const newPayload: Record<string, unknown> = {
        id: newId,
        name: productData.name,
        brand: productData.brand,
        category: productData.category,
        unit: productData.unit,
        sellingPrice: productData.sellingPrice,
        mrp: productData.mrp,
        rating: 4.8,
        ratingCount: 'New',
        createdAt: serverTimestamp(),
      };
      if (productData.imageUrl) {
        newPayload.imageUrl = productData.imageUrl;
      }

      await setDoc(doc(db, 'products', newId), newPayload);
      showToast('success', `Added "${productData.name}" to Firestore.`);
    } catch (err) {
      console.error('Save product error:', OperationType.WRITE, err);
      showToast('error', formatFirebaseError(err));
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      showToast('info', 'Product deleted from Firestore.');
    } catch (err) {
      console.error('Delete product error:', OperationType.DELETE, err);
      showToast('error', formatFirebaseError(err));
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Order status updated to "${status}".`);
    } catch (err) {
      console.error('Update order status error:', OperationType.UPDATE, err);
      showToast('error', formatFirebaseError(err));
    }
  };

  const handleSaveStorePaymentSettings = async (settings: {
    upiId: string;
    merchantName: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const cleanUpi = settings.upiId.trim();
    const cleanMerchant = settings.merchantName.trim();

    if (
      cleanUpi.length < 5 ||
      cleanUpi.length > 100 ||
      !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(cleanUpi)
    ) {
      return {
        ok: false,
        error: 'Please enter a valid UPI ID (e.g. yourshop@okicici or 9876543210@ybl).',
      };
    }

    if (cleanMerchant.length < 2 || cleanMerchant.length > 80) {
      return {
        ok: false,
        error: 'Store display name must be between 2 and 80 characters.',
      };
    }

    try {
      await setDoc(doc(db, 'storeSettings', 'payment'), {
        id: 'payment',
        upiId: cleanUpi,
        merchantName: cleanMerchant,
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Store UPI ID (${cleanUpi}) saved to Firestore.`);
      return { ok: true };
    } catch (err) {
      const msg = formatFirebaseError(err);
      showToast('error', msg);
      return { ok: false, error: msg };
    }
  };

  const handleResetDemoData = async () => {
    try {
      const [existingProducts, existingCategories, existingOrders] =
        await Promise.all([
          getDocs(collection(db, 'products')),
          getDocs(collection(db, 'categories')),
          getDocs(collection(db, 'orders')),
        ]);

      const batch = writeBatch(db);
      existingProducts.forEach((d) => batch.delete(d.ref));
      existingCategories.forEach((d) => batch.delete(d.ref));
      existingOrders.forEach((d) => batch.delete(d.ref));

      DEFAULT_CATEGORIES.filter((c) => c !== 'All Items').forEach((name, idx) => {
        const catId = slugifyId(name);
        batch.set(doc(db, 'categories', catId), {
          id: catId,
          name,
          sortOrder: idx + 1,
          createdAt: serverTimestamp(),
        });
      });

      DEFAULT_PRODUCTS.forEach((prod) => {
        const prodPayload: Record<string, unknown> = {
          id: prod.id,
          name: prod.name,
          brand: prod.brand,
          category: prod.category,
          unit: prod.unit,
          sellingPrice: prod.sellingPrice,
          mrp: prod.mrp,
          rating: prod.rating,
          ratingCount: prod.ratingCount,
          createdAt: serverTimestamp(),
        };
        if (prod.imageUrl) prodPayload.imageUrl = prod.imageUrl;
        if (prod.artworkKey) prodPayload.artworkKey = prod.artworkKey;
        batch.set(doc(db, 'products', prod.id), prodPayload);
      });

      buildSeedOrders().forEach((ord) => {
        batch.set(doc(db, 'orders', ord.id), {
          ...ord,
          createdAt: Timestamp.fromDate(new Date(ord.createdAt)),
        });
      });

      await batch.commit();
      setCart([]);
      setSelectedCategory('All Items');
      setSearchQuery('');
      showToast('success', 'Default store catalog & sample orders synced to Firestore.');
    } catch (err) {
      console.error('Reset demo data error:', OperationType.WRITE, err);
      showToast('error', formatFirebaseError(err));
    }
  };

  const handleResetHome = () => {
    setSearchQuery('');
    setSelectedCategory('All Items');
    setSortBy('relevance');
    setCurrentView('store');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentView === 'admin-login') {
    return (
      <>
        <AdminLogin
          onLoginSuccess={handleAdminLoginSuccess}
          onBackToStore={() => setCurrentView('store')}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  if (currentView === 'admin') {
    if (!isAdminLoggedIn) {
      return (
        <>
          <AdminLogin
            onLoginSuccess={handleAdminLoginSuccess}
            onBackToStore={() => setCurrentView('store')}
          />
          <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
        </>
      );
    }

    return (
      <>
        <AdminDashboard
          adminEmail={firebaseUser?.email || 'admin@nearbystore.com'}
          products={products}
          categories={categories}
          orders={orders}
          isFirestoreCatalogEmpty={isFirestoreCatalogEmpty}
          storePaymentSettings={storePaymentSettings}
          onAddCategory={handleAddCategory}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onSaveStorePaymentSettings={handleSaveStorePaymentSettings}
          onResetDemoData={handleResetDemoData}
          onViewCustomerStore={() => setCurrentView('store')}
          onAdminLogout={handleAdminLogout}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F8] text-[#111827]">
      <Header
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          if (currentView !== 'store') {
            setCurrentView('store');
          }
        }}
        cartItemCount={totalCartItems}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenLogin={() => {
          setPendingAuthAction(null);
          setAuthContextMessage(null);
          setIsAuthModalOpen(true);
        }}
        onOpenAdminPortal={handleOpenAdminPortal}
        onResetHome={handleResetHome}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenOrders={() => {
          setCurrentView('orders');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        showSearch={currentView === 'store'}
        isAdminLoggedIn={isAdminLoggedIn}
      />

      {currentView === 'store' && (
        <>
          <CategoryBar
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            categoryCounts={categoryCounts}
          />

          <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6">
            {/* Clean Store Catalog Header & Controls */}
            <section
              aria-label="Store catalog summary"
              className="bg-white border border-[#E5E7EB] rounded-lg px-3.5 sm:px-5 py-3 sm:py-3.5 mb-3.5 sm:mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3"
            >
              <div>
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <h1 className="text-base sm:text-xl font-bold text-[#111827]">
                    {selectedCategory === 'All Items'
                      ? 'Daily Essentials & Groceries'
                      : selectedCategory}
                  </h1>
                  <span className="text-xs sm:text-sm text-[#6B7280] tabular-nums">
                    {filteredProducts.length}{' '}
                    {filteredProducts.length === 1 ? 'item' : 'items'}
                    {searchQuery.trim()
                      ? ` matching "${searchQuery.trim()}"`
                      : ''}
                  </span>
                </div>
                <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-[#4B5563]">
                  <Truck
                    className="w-3.5 h-3.5 text-[#0D9488] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Free delivery on orders ₹499+ · Morning & Evening slots
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                <label
                  htmlFor="sort-products"
                  className="text-xs font-medium text-[#4B5563] whitespace-nowrap"
                >
                  Sort by
                </label>
                <select
                  id="sort-products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 px-3 text-xs sm:text-sm font-medium text-[#111827] bg-[#F4F6F8] border border-[#E5E7EB] rounded-lg focus:bg-white focus:outline-none focus:border-[#0D9488] cursor-pointer"
                >
                  <option value="relevance">Relevance</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="discount">Highest Discount</option>
                </select>
              </div>
            </section>

            {/* Product Grid: 2 columns on mobile, 3 on tablet, 4 on desktop */}
            {filteredProducts.length > 0 ? (
              <section aria-label="Products">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      quantityInCart={cartQuantityById[product.id] ?? 0}
                      onAddToCart={handleAddToCart}
                      onUpdateQuantity={handleUpdateQuantity}
                      onBuyNow={handleBuyNow}
                    />
                  ))}
                </div>
              </section>
            ) : (
              <section
                aria-label="No matching products"
                className="bg-white border border-[#E5E7EB] rounded-lg py-16 px-4 text-center"
              >
                <div className="w-12 h-12 mx-auto rounded-full bg-[#F4F6F8] border border-[#E5E7EB] flex items-center justify-center mb-3">
                  <PackageSearch className="w-6 h-6 text-[#6B7280]" />
                </div>
                <h2 className="text-base font-semibold text-[#111827]">
                  No matching items found
                </h2>
                <p className="text-sm text-[#6B7280] mt-1 max-w-md mx-auto">
                  Try searching for another product name, brand, or switch back
                  to All Items.
                </p>
                <button
                  type="button"
                  onClick={handleResetHome}
                  className="mt-5 px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
                >
                  Show All Items
                </button>
              </section>
            )}
          </main>
        </>
      )}

      {currentView === 'checkout' && currentUser && (
        <CheckoutPage
          customer={currentUser}
          items={cart}
          storePaymentSettings={storePaymentSettings}
          onBackToStore={() => setCurrentView('store')}
          onSaveAddress={handleSaveAddress}
          onPlaceOrder={handlePlaceOrder}
        />
      )}

      {currentView === 'invoice' && activeInvoice && (
        <InvoiceView
          order={activeInvoice}
          onContinueShopping={() => setCurrentView('store')}
          onViewAllOrders={() => setCurrentView('orders')}
        />
      )}

      {currentView === 'orders' && (
        <OrdersView
          orders={customerOrders}
          onBackToStore={() => setCurrentView('store')}
          onSelectOrder={(order) => {
            setActiveInvoice(order);
            setCurrentView('invoice');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      <footer className="no-print bg-white border-t border-[#E5E7EB] mt-8 pb-24 md:pb-0">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B7280]">
          <p>
            © {new Date().getFullYear()} Near by Store · Neighborhood General
            Store
          </p>
          <div className="flex items-center gap-5">
            {currentUser ? (
              <button
                type="button"
                onClick={() => setCurrentView('orders')}
                className="hover:text-[#111827] hover:underline underline-offset-4 cursor-pointer"
              >
                My Orders / Invoices
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPendingAuthAction(null);
                  setAuthContextMessage(null);
                  setIsAuthModalOpen(true);
                }}
                className="hover:text-[#111827] hover:underline underline-offset-4 cursor-pointer"
              >
                Customer Login
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenAdminPortal}
              className="hover:text-[#111827] hover:underline underline-offset-4 cursor-pointer"
            >
              {isAdminLoggedIn ? 'Admin Dashboard' : 'Admin Portal'}
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onProceedToCheckout={handleProceedToCheckout}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingAuthAction(null);
          setAuthContextMessage(null);
        }}
        onAuthComplete={handleAuthComplete}
        contextMessage={authContextMessage}
      />

      <MobileBottomNav
        currentView={currentView}
        cartItemCount={totalCartItems}
        currentUser={currentUser}
        isAdminLoggedIn={isAdminLoggedIn}
        categories={categories}
        selectedCategory={selectedCategory}
        categoryCounts={categoryCounts}
        onResetHome={handleResetHome}
        onSelectCategory={setSelectedCategory}
        onOpenOrders={() => {
          setCurrentView('orders');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenLogin={() => {
          setPendingAuthAction(null);
          setAuthContextMessage(null);
          setIsAuthModalOpen(true);
        }}
        onLogout={handleLogout}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAdminPortal={handleOpenAdminPortal}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
