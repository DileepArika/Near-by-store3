import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  FolderPlus,
  IndianRupee,
  LayoutGrid,
  Loader2,
  LogOut,
  Package,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getDiscountPercent } from '../data/products';
import { Order, OrderStatus, Product, StorePaymentSettings } from '../types';
import { Logo } from './Logo';
import { ProductArtwork } from './ProductArtwork';
import { ProductFormModal } from './ProductFormModal';

interface AdminDashboardProps {
  adminEmail: string;
  products: Product[];
  categories: string[];
  orders: Order[];
  isFirestoreCatalogEmpty: boolean;
  storePaymentSettings: StorePaymentSettings | null;
  onAddCategory: (
    categoryName: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveProduct: (
    productData: Omit<Product, 'id' | 'rating' | 'ratingCount'> & { id?: string }
  ) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onSaveStorePaymentSettings: (settings: {
    upiId: string;
    merchantName: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onResetDemoData: () => Promise<void>;
  onViewCustomerStore: () => void;
  onAdminLogout: () => Promise<void> | void;
}

type AdminSection = 'overview' | 'products' | 'categories' | 'payments';

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function AdminDashboard({
  adminEmail,
  products,
  categories,
  orders,
  isFirestoreCatalogEmpty,
  storePaymentSettings,
  onAddCategory,
  onSaveProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onSaveStorePaymentSettings,
  onResetDemoData,
  onViewCustomerStore,
  onAdminLogout,
}: AdminDashboardProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [resetFeedback, setResetFeedback] = useState(false);

  // Store UPI / Payment Settings form state
  const [storeUpiId, setStoreUpiId] = useState(storePaymentSettings?.upiId || '');
  const [storeMerchantName, setStoreMerchantName] = useState(
    storePaymentSettings?.merchantName || 'Near by Store'
  );
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSavedMsg, setPaymentSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (storePaymentSettings) {
      setStoreUpiId(storePaymentSettings.upiId);
      setStoreMerchantName(storePaymentSettings.merchantName);
    }
  }, [storePaymentSettings]);

  // Orders filter state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');

  // Product inventory filter & modal state
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All Items');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Category creation state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categorySuccess, setCategorySuccess] = useState<string | null>(null);

  // Live Sales KPIs calculated from global orders
  const analytics = useMemo(() => {
    const now = new Date();
    const todayY = now.getFullYear();
    const todayM = now.getMonth();
    const todayD = now.getDate();

    let todaySales = 0;
    let todayCount = 0;
    let monthSales = 0;
    let monthCount = 0;
    let totalSales = 0;

    for (const order of orders) {
      totalSales += order.grandTotal;
      const d = new Date(order.createdAt);
      if (d.getFullYear() === todayY && d.getMonth() === todayM) {
        monthSales += order.grandTotal;
        monthCount += 1;
        if (d.getDate() === todayD) {
          todaySales += order.grandTotal;
          todayCount += 1;
        }
      }
    }

    return {
      todaySales,
      todayCount,
      monthSales,
      monthCount,
      totalSales,
      totalCount: orders.length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        orderStatusFilter === 'All' || order.status === orderStatusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        order.invoiceNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.paymentDetailLabel.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredInventory = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCat =
        productCategoryFilter === 'All Items' ||
        product.category === productCategoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.unit.toLowerCase().includes(q)
      );
    });
  }, [products, productSearch, productCategoryFilter]);

  const manageableCategories = useMemo(
    () => categories.filter((c) => c !== 'All Items'),
    [categories]
  );

  const productCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  const handleCategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCategoryError(null);
    setCategorySuccess(null);

    const res = await onAddCategory(newCategoryName);
    if (!res.ok) {
      setCategoryError(res.error || 'Could not add category.');
      return;
    }

    setCategorySuccess(`Added "${newCategoryName.trim()}" to store categories.`);
    setNewCategoryName('');
  };

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (product: Product) => {
    setEditingProduct(product);
    setIsProductModalOpen(true);
  };

  const handlePaymentSettingsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    setPaymentSavedMsg(null);
    setIsSavingPayment(true);
    try {
      const res = await onSaveStorePaymentSettings({
        upiId: storeUpiId,
        merchantName: storeMerchantName,
      });
      if (!res.ok) {
        setPaymentError(res.error || 'Could not save UPI settings.');
        return;
      }
      setPaymentSavedMsg(
        `Saved! All customer QR payments will now go directly to ${storeUpiId.trim()}.`
      );
    } finally {
      setIsSavingPayment(false);
    }
  };

  const navItems: { id: AdminSection; label: string; icon: typeof BarChart3 }[] = [
    { id: 'overview', label: 'Overview & Orders', icon: BarChart3 },
    { id: 'products', label: 'Products & Inventory', icon: Package },
    { id: 'categories', label: 'Categories', icon: LayoutGrid },
    { id: 'payments', label: 'Payment & UPI', icon: QrCode },
  ];

  const sectionTitles: Record<AdminSection, string> = {
    overview: 'Sales Analytics & Customer Orders',
    products: 'Product & Inventory Management',
    categories: 'Category Management',
    payments: 'Store UPI & QR Payment Settings',
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#111827] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#E5E7EB]">
        <div className="h-16 px-5 border-b border-[#E5E7EB] flex items-center justify-between">
          <Logo />
        </div>

        <div className="px-4 py-3 border-b border-[#F3F4F6]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Store Admin Console
          </p>
          <p className="text-xs text-[#374151] mt-0.5 truncate">
            {adminEmail}
          </p>
        </div>

        <nav aria-label="Admin sections" className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#F0FDFA] text-[#0F766E] border border-[#CCFBF1]'
                    : 'text-[#374151] hover:bg-[#F4F6F8] hover:text-[#111827] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#0D9488]' : 'text-[#6B7280]'
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5E7EB] space-y-2">
          <button
            type="button"
            onClick={() => setIsResetConfirmOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#4B5563] bg-white hover:bg-[#F4F6F8] border border-[#E5E7EB] rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>
          <button
            type="button"
            onClick={onViewCustomerStore}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#374151] bg-[#F4F6F8] hover:bg-[#E5E7EB]/70 border border-[#E5E7EB] rounded-lg transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View Customer Store</span>
          </button>
          <button
            type="button"
            onClick={onAdminLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Admin Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Admin Header Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden shrink-0">
                <Logo />
              </div>
              <div className="hidden sm:flex items-center gap-2 text-sm min-w-0">
                <span className="text-[#6B7280]">Admin Portal</span>
                <span className="text-[#9CA3AF]">/</span>
                <h1 className="font-bold text-[#111827] truncate">
                  {sectionTitles[activeSection]}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#4B5563] bg-white border border-[#E5E7EB] hover:bg-[#F4F6F8] hover:text-[#111827] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Demo Data</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAddProduct}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add New Product</span>
              </button>

              <button
                type="button"
                onClick={onAdminLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-[#B91C1C] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Admin Logout</span>
                <span className="sm:hidden">Logout</span>
              </button>
            </div>
          </div>

          {/* Mobile Section Navigation */}
          <div className="lg:hidden border-t border-[#E5E7EB] px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar bg-[#F9FAFB]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0D9488] text-white border-[#0D9488]'
                      : 'bg-white text-[#374151] border-[#E5E7EB]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onViewCustomerStore}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#E5E7EB] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Storefront</span>
            </button>
            <button
              type="button"
              onClick={() => setIsResetConfirmOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#4B5563] bg-white border border-[#E5E7EB] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {isFirestoreCatalogEmpty && (
            <div className="px-4 py-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#92400E]">
              <span>
                Your Cloud Firestore <strong>products</strong> & <strong>categories</strong> collections are empty. Seed the 12 default items and sample orders to start live sync.
              </span>
              <button
                type="button"
                onClick={async () => {
                  await onResetDemoData();
                  setResetFeedback(true);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Seed Default Catalog to Firestore
              </button>
            </div>
          )}

          {resetFeedback && (
            <div
              role="status"
              className="px-4 py-3 bg-[#F0FDFA] border border-[#99F6E4] rounded-lg flex items-center justify-between gap-3 text-xs sm:text-sm font-medium text-[#0F766E]"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Demo store data restored: default products, categories, and sample orders are active.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setResetFeedback(false)}
                aria-label="Dismiss notice"
                className="p-1 hover:bg-[#CCFBF1] rounded cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {/* SECTION 1: OVERVIEW & RECENT ORDERS */}
          {activeSection === 'overview' && (
            <>
              {!storePaymentSettings?.upiId && (
                <div className="px-4 py-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#92400E]">
                  <span>
                    <strong>Store UPI ID not set:</strong> Add your real GPay / PhonePe / Paytm UPI ID so customer QR payments go directly to your bank account.
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveSection('payments')}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Configure Store UPI
                  </button>
                </div>
              )}

              {/* 3 High-Contrast KPI Cards */}
              <section aria-label="Sales analytics overview">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#6B7280]">
                        Today Sales (₹)
                      </p>
                      <IndianRupee className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                    </div>
                    <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
                      {formatInr(analytics.todaySales)}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280] tabular-nums">
                      {analytics.todayCount}{' '}
                      {analytics.todayCount === 1 ? 'order' : 'orders'} placed today
                    </p>
                  </div>

                  <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#6B7280]">
                        Month Sales (₹)
                      </p>
                      <BarChart3 className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                    </div>
                    <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
                      {formatInr(analytics.monthSales)}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280] tabular-nums">
                      {analytics.monthCount}{' '}
                      {analytics.monthCount === 1 ? 'order' : 'orders'} in current month
                    </p>
                  </div>

                  <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#6B7280]">
                        Total Sales (₹)
                      </p>
                      <ShoppingBag className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                    </div>
                    <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
                      {formatInr(analytics.totalSales)}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280] tabular-nums">
                      Cumulative across {analytics.totalCount}{' '}
                      {analytics.totalCount === 1 ? 'order' : 'orders'}
                    </p>
                  </div>
                </div>
              </section>

              {/* Recent Customer Orders Table */}
              <section
                aria-label="Recent customer orders"
                className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      Recent Customer Orders
                    </h2>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      Update fulfillment status across morning and evening delivery slots
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search
                        className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search invoice or customer..."
                        aria-label="Search customer orders"
                        className="h-9 pl-8 pr-3 w-52 bg-[#F4F6F8] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] focus:bg-white focus:outline-none focus:border-[#0D9488]"
                      />
                    </div>

                    <select
                      value={orderStatusFilter}
                      onChange={(e) =>
                        setOrderStatusFilter(e.target.value as 'All' | OrderStatus)
                      }
                      aria-label="Filter orders by status"
                      className="h-9 px-3 bg-[#F4F6F8] border border-[#E5E7EB] rounded-lg text-xs font-medium text-[#111827] focus:bg-white focus:outline-none focus:border-[#0D9488] cursor-pointer"
                    >
                      <option value="All">All Statuses</option>
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="py-12 px-4 text-center text-sm text-[#6B7280]">
                    No customer orders match your current filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                          <th className="py-3 px-5">Invoice ID</th>
                          <th className="py-3 px-4">Customer Name</th>
                          <th className="py-3 px-4">Delivery Slot</th>
                          <th className="py-3 px-4">Payment Method</th>
                          <th className="py-3 px-4 text-right">Amount (₹)</th>
                          <th className="py-3 px-5 text-right">Order Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F4F6] text-sm">
                        {filteredOrders.map((order) => {
                          const slotBadgeText =
                            order.deliverySlot === 'morning'
                              ? '7AM - 10AM'
                              : '3PM - 6PM';

                          return (
                            <tr
                              key={order.id}
                              className="hover:bg-[#F9FAFB] transition-colors"
                            >
                              <td className="py-3 px-5 font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                                #{order.invoiceNumber}
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-medium text-[#111827]">
                                  {order.customerName}
                                </p>
                                <p className="text-xs text-[#6B7280] tabular-nums">
                                  +91 {order.customerMobile}
                                </p>
                              </td>
                              <td className="py-3 px-4 text-xs font-medium text-[#374151] tabular-nums whitespace-nowrap">
                                {slotBadgeText}
                              </td>
                              <td className="py-3 px-4 text-xs text-[#4B5563]">
                                {order.paymentDetailLabel}
                              </td>
                              <td className="py-3 px-4 text-right font-bold text-[#111827] tabular-nums whitespace-nowrap">
                                {formatInr(order.grandTotal)}
                              </td>
                              <td className="py-3 px-5 text-right whitespace-nowrap">
                                <select
                                  value={order.status}
                                  onChange={(e) =>
                                    onUpdateOrderStatus(
                                      order.id,
                                      e.target.value as OrderStatus
                                    )
                                  }
                                  aria-label={`Order status for ${order.invoiceNumber}`}
                                  className={`h-8 px-2.5 text-xs font-semibold rounded-md border cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 ${
                                    order.status === 'Delivered'
                                      ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                                      : order.status === 'Out for Delivery'
                                      ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                                      : 'bg-white text-[#111827] border-[#E5E7EB]'
                                  }`}
                                >
                                  {ORDER_STATUSES.map((status) => (
                                    <option key={status} value={status}>
                                      {status}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* SECTION 2: PRODUCTS & INVENTORY MANAGEMENT */}
          {activeSection === 'products' && (
            <section
              aria-label="Product inventory management"
              className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Product Inventory ({filteredInventory.length})
                  </h2>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Edits, additions, and deletions sync live with the customer storefront
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search product or brand..."
                      aria-label="Search inventory products"
                      className="h-9 pl-8 pr-3 w-52 bg-[#F4F6F8] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] focus:bg-white focus:outline-none focus:border-[#0D9488]"
                    />
                  </div>

                  <select
                    value={productCategoryFilter}
                    onChange={(e) => setProductCategoryFilter(e.target.value)}
                    aria-label="Filter inventory by category"
                    className="h-9 px-3 bg-[#F4F6F8] border border-[#E5E7EB] rounded-lg text-xs font-medium text-[#111827] focus:bg-white focus:outline-none focus:border-[#0D9488] cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleOpenAddProduct}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add New Product</span>
                  </button>
                </div>
              </div>

              {filteredInventory.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <p className="text-sm text-[#6B7280]">
                    No inventory items match your search or category filter.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        <th className="py-3 px-5">Product</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Weight / Unit</th>
                        <th className="py-3 px-4 text-right">Selling vs. MRP</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6] text-sm">
                      {filteredInventory.map((product) => {
                        const discount = getDiscountPercent(
                          product.mrp,
                          product.sellingPrice
                        );
                        const isConfirmingDelete = confirmDeleteId === product.id;

                        return (
                          <tr
                            key={product.id}
                            className="hover:bg-[#F9FAFB] transition-colors"
                          >
                            <td className="py-3 px-5">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-9 bg-[#F8FAFC] border border-[#E5E7EB] rounded overflow-hidden shrink-0">
                                  {product.imageUrl ? (
                                    <img
                                      src={product.imageUrl}
                                      alt={product.name}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <ProductArtwork
                                      artworkKey={product.artworkKey}
                                      title={product.name}
                                      brand={product.brand}
                                      unit={product.unit}
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#111827] truncate max-w-xs">
                                    {product.name}
                                  </p>
                                  <p className="text-xs text-[#6B7280]">
                                    {product.brand}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs text-[#374151] whitespace-nowrap">
                              {product.category}
                            </td>
                            <td className="py-3 px-4 text-xs font-medium text-[#4B5563] whitespace-nowrap">
                              {product.unit}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-baseline gap-1.5">
                                <span className="font-bold text-[#111827] tabular-nums">
                                  ₹{product.sellingPrice}
                                </span>
                                {product.mrp > product.sellingPrice && (
                                  <span className="text-xs text-[#6B7280] line-through tabular-nums">
                                    ₹{product.mrp}
                                  </span>
                                )}
                              </div>
                              {discount > 0 && (
                                <p className="text-[11px] font-semibold text-[#B45309] tabular-nums">
                                  {discount}% OFF
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-5 text-right whitespace-nowrap">
                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteProduct(product.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-md cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2.5 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#E5E7EB] hover:bg-[#F4F6F8] rounded-md cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditProduct(product)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] hover:bg-[#CCFBF1]/60 rounded-md cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" aria-hidden="true" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(product.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* SECTION 3: CATEGORY MANAGEMENT */}
          {activeSection === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Inline Add New Category Form */}
              <section className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-lg p-5">
                <div className="flex items-center gap-2.5 pb-3.5 border-b border-[#E5E7EB]">
                  <FolderPlus className="w-5 h-5 text-[#0D9488]" aria-hidden="true" />
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      Add New Category
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Syncs immediately to Product Form & Customer Storefront
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCategorySubmit} className="mt-4 space-y-3.5">
                  {categoryError && (
                    <div
                      role="alert"
                      className="px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs font-medium text-[#B91C1C]"
                    >
                      {categoryError}
                    </div>
                  )}
                  {categorySuccess && (
                    <div
                      role="status"
                      className="px-3 py-2 bg-[#F0FDFA] border border-[#99F6E4] rounded-lg text-xs font-medium text-[#0F766E]"
                    >
                      {categorySuccess}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="new-category-name"
                      className="block text-xs font-semibold text-[#374151] mb-1.5"
                    >
                      Category Name *
                    </label>
                    <input
                      id="new-category-name"
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => {
                        setNewCategoryName(e.target.value);
                        setCategoryError(null);
                      }}
                      placeholder="e.g. Fresh Fruits & Vegetables"
                      className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full h-10 px-4 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
                  >
                    Add Category
                  </button>
                </form>
              </section>

              {/* Existing Categories Table */}
              <section className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#111827]">
                    Active Store Categories ({manageableCategories.length})
                  </h2>
                </div>

                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                      <th className="py-3 px-5">Category Name</th>
                      <th className="py-3 px-5 text-right">Listed Products</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6] text-sm">
                    {manageableCategories.map((cat) => (
                      <tr key={cat} className="hover:bg-[#F9FAFB]">
                        <td className="py-3 px-5 font-medium text-[#111827]">
                          {cat}
                        </td>
                        <td className="py-3 px-5 text-right font-semibold text-[#374151] tabular-nums">
                          {productCountByCategory[cat] || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          )}

          {/* SECTION 4: STORE PAYMENT & UPI SETTINGS */}
          {activeSection === 'payments' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg p-5 sm:p-6">
                <div className="flex items-center gap-2.5 pb-4 border-b border-[#E5E7EB]">
                  <QrCode className="w-5 h-5 text-[#0D9488]" aria-hidden="true" />
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      Store UPI Receiving Account
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Customer QR Code & UPI payments at checkout will be credited directly to this UPI ID
                    </p>
                  </div>
                </div>

                <form onSubmit={handlePaymentSettingsSubmit} className="mt-5 space-y-4">
                  {paymentError && (
                    <div
                      role="alert"
                      className="px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs font-medium text-[#B91C1C]"
                    >
                      {paymentError}
                    </div>
                  )}
                  {paymentSavedMsg && (
                    <div
                      role="status"
                      className="px-3.5 py-2.5 bg-[#F0FDFA] border border-[#99F6E4] rounded-lg text-xs font-medium text-[#0F766E]"
                    >
                      {paymentSavedMsg}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="store-merchant-name"
                      className="block text-xs font-semibold text-[#374151] mb-1.5"
                    >
                      Store / Merchant Display Name *
                    </label>
                    <input
                      id="store-merchant-name"
                      type="text"
                      maxLength={80}
                      value={storeMerchantName}
                      onChange={(e) => {
                        setStoreMerchantName(e.target.value);
                        setPaymentError(null);
                      }}
                      placeholder="Near by Store"
                      className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      required
                    />
                    <p className="mt-1 text-[11px] text-[#6B7280]">
                      Shown inside the customer&apos;s UPI app when they scan your QR code.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="store-upi-id"
                      className="block text-xs font-semibold text-[#374151] mb-1.5"
                    >
                      Store UPI ID (GPay / PhonePe / Paytm) *
                    </label>
                    <input
                      id="store-upi-id"
                      type="text"
                      maxLength={100}
                      value={storeUpiId}
                      onChange={(e) => {
                        setStoreUpiId(e.target.value);
                        setPaymentError(null);
                      }}
                      placeholder="e.g. 9876543210@ybl or nearbystore@okicici"
                      className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      required
                    />
                    <p className="mt-1 text-[11px] text-[#6B7280]">
                      Enter your own bank-linked UPI handle. Direct UPI transfers have zero commission.
                    </p>
                  </div>

                  <div className="p-3.5 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg text-xs text-[#4B5563] leading-relaxed">
                    <strong className="text-[#111827]">How verification works:</strong> When a customer pays using your QR code, they can enter their 12-digit UTR / Transaction Reference ID at checkout. You can verify the credited amount in your GPay/PhonePe/bank app and see the UTR in <strong>Overview &amp; Orders</strong> before packing.
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingPayment}
                    className="h-10 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                  >
                    {isSavingPayment && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>{isSavingPayment ? 'Saving...' : 'Save Store UPI Settings'}</span>
                  </button>
                </form>
              </section>

              <section className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-lg p-5 sm:p-6 text-center">
                <h3 className="text-sm font-bold text-[#111827]">
                  Live Checkout QR Preview
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Test scanning with your phone camera or UPI app
                </p>

                <div className="mt-5 inline-flex p-4 bg-white border border-[#E5E7EB] rounded-lg">
                  {storeUpiId.trim() &&
                  /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(storeUpiId.trim()) ? (
                    <QRCodeSVG
                      value={`upi://pay?pa=${storeUpiId.trim()}&pn=${encodeURIComponent(
                        storeMerchantName.trim() || 'Near by Store'
                      )}&cu=INR`}
                      size={176}
                      level="M"
                      bgColor="#FFFFFF"
                      fgColor="#111827"
                    />
                  ) : (
                    <div className="w-44 h-44 flex flex-col items-center justify-center bg-[#F4F6F8] rounded text-xs text-[#6B7280] px-4">
                      <QrCode className="w-8 h-8 text-[#9CA3AF] mb-2" />
                      <span>Enter a valid UPI ID to preview your live store QR</span>
                    </div>
                  )}
                </div>

                <div className="mt-4">
                  <p className="text-sm font-bold text-[#111827]">
                    {storeMerchantName.trim() || 'Near by Store'}
                  </p>
                  <p className="text-xs font-medium text-[#0D9488] mt-0.5">
                    {storeUpiId.trim() || 'No UPI ID saved yet'}
                  </p>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      <ProductFormModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        categories={categories}
        editingProduct={editingProduct}
        onSave={onSaveProduct}
      />

      {/* Reset Demo Data Confirmation Dialog */}
      {isResetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-demo-title"
        >
          <div
            className="fixed inset-0 bg-[#111827]/45"
            onClick={() => setIsResetConfirmOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md bg-white border border-[#E5E7EB] rounded-lg shadow-xl p-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
              </div>
              <div>
                <h2
                  id="reset-demo-title"
                  className="text-base font-bold text-[#111827]"
                >
                  Reset Demo Data?
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                  This clears all saved store data in browser storage (products,
                  custom categories, customer orders, cart, and customer session)
                  and restores the original default Near by Store catalog and
                  sample orders.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#E5E7EB] hover:bg-[#F4F6F8] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onResetDemoData();
                  setIsResetConfirmOpen(false);
                  setResetFeedback(true);
                  setProductCategoryFilter('All Items');
                  setProductSearch('');
                  setOrderSearch('');
                  setOrderStatusFilter('All');
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
