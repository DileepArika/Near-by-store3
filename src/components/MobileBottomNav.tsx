import {
  FileText,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { AppView, Category, CustomerProfile } from '../types';

interface MobileBottomNavProps {
  currentView: AppView;
  cartItemCount: number;
  currentUser: CustomerProfile | null;
  isAdminLoggedIn: boolean;
  categories: Category[];
  selectedCategory: Category;
  categoryCounts: Record<string, number>;
  onResetHome: () => void;
  onSelectCategory: (category: Category) => void;
  onOpenOrders: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  onOpenCart: () => void;
  onOpenAdminPortal: () => void;
}

export function MobileBottomNav({
  currentView,
  cartItemCount,
  currentUser,
  isAdminLoggedIn,
  categories,
  selectedCategory,
  categoryCounts,
  onResetHome,
  onSelectCategory,
  onOpenOrders,
  onOpenLogin,
  onLogout,
  onOpenCart,
  onOpenAdminPortal,
}: MobileBottomNavProps) {
  const [activeSheet, setActiveSheet] = useState<'categories' | 'account' | null>(null);

  const handleTabHome = () => {
    setActiveSheet(null);
    onResetHome();
  };

  const handleTabCategories = () => {
    setActiveSheet((prev) => (prev === 'categories' ? null : 'categories'));
  };

  const handleTabOrders = () => {
    setActiveSheet(null);
    if (!currentUser) {
      onOpenLogin();
      return;
    }
    onOpenOrders();
  };

  const handleTabAccount = () => {
    setActiveSheet((prev) => (prev === 'account' ? null : 'account'));
  };

  const handleTabCart = () => {
    setActiveSheet(null);
    onOpenCart();
  };

  return (
    <>
      {/* Quick Bottom Sheet for Categories or Account */}
      {activeSheet && (
        <div className="no-print md:hidden fixed inset-0 z-40 flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-[#111827]/40"
            onClick={() => setActiveSheet(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 bg-white border-t border-[#E5E7EB] rounded-t-2xl shadow-xl max-h-[75vh] flex flex-col pb-20">
            <div className="px-4 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">
                {activeSheet === 'categories'
                  ? 'Shop by Category'
                  : currentUser
                  ? 'My Account'
                  : 'Account & Store Portal'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Close panel"
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeSheet === 'categories' ? (
              <div className="overflow-y-auto p-3 grid grid-cols-2 gap-2">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat);
                        setActiveSheet(null);
                        if (currentView !== 'store') {
                          onResetHome();
                        }
                      }}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 ${
                        isActive
                          ? 'bg-[#F0FDFA] border-[#0D9488] text-[#0F766E]'
                          : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#111827]'
                      }`}
                    >
                      <span className="text-xs font-semibold truncate">{cat}</span>
                      <span className="text-[11px] font-medium text-[#6B7280] tabular-nums shrink-0">
                        {categoryCounts[cat] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 space-y-2.5">
                {currentUser ? (
                  <div className="p-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl">
                    <p className="text-sm font-bold text-[#111827]">
                      {currentUser.name}
                    </p>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {currentUser.email || (currentUser.mobile ? `+91 ${currentUser.mobile}` : '')}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSheet(null);
                      onOpenLogin();
                    }}
                    className="w-full h-10 px-4 flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-xl"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Customer Login / Sign Up</span>
                  </button>
                )}

                {currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSheet(null);
                      onOpenOrders();
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-xl flex items-center gap-2.5"
                  >
                    <FileText className="w-4 h-4 text-[#0D9488]" />
                    <span>My Orders & Invoices</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActiveSheet(null);
                    onOpenAdminPortal();
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-xl flex items-center gap-2.5"
                >
                  <ShieldCheck className="w-4 h-4 text-[#0D9488]" />
                  <span>{isAdminLoggedIn ? 'Admin Dashboard' : 'Admin Portal'}</span>
                </button>

                {currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSheet(null);
                      onLogout();
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-center gap-2.5"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Flipkart-Style Floating Bottom Navigation Pill Bar (Mobile Only) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="no-print md:hidden fixed bottom-2.5 inset-x-3 z-40"
      >
        <div className="bg-white/95 backdrop-blur-xs border border-[#E5E7EB] rounded-2xl shadow-[0_4px_20px_rgba(17,24,39,0.12)] px-1.5 py-1.5 grid grid-cols-5 items-center">
          <button
            type="button"
            onClick={handleTabHome}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors ${
              currentView === 'store' && !activeSheet
                ? 'bg-[#F0FDFA] text-[#0D9488]'
                : 'text-[#4B5563]'
            }`}
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-semibold mt-0.5">Home</span>
          </button>

          <button
            type="button"
            onClick={handleTabCategories}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors ${
              activeSheet === 'categories'
                ? 'bg-[#F0FDFA] text-[#0D9488]'
                : 'text-[#4B5563]'
            }`}
          >
            <LayoutGrid className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-semibold mt-0.5">Categories</span>
          </button>

          <button
            type="button"
            onClick={handleTabOrders}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors ${
              (currentView === 'orders' || currentView === 'invoice') && !activeSheet
                ? 'bg-[#F0FDFA] text-[#0D9488]'
                : 'text-[#4B5563]'
            }`}
          >
            <FileText className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-semibold mt-0.5">Orders</span>
          </button>

          <button
            type="button"
            onClick={handleTabAccount}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors ${
              activeSheet === 'account'
                ? 'bg-[#F0FDFA] text-[#0D9488]'
                : 'text-[#4B5563]'
            }`}
          >
            <User className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-semibold mt-0.5 truncate max-w-[56px]">
              {currentUser ? currentUser.name.split(' ')[0] : 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleTabCart}
            aria-label={`Cart, ${cartItemCount} items`}
            className="relative flex flex-col items-center justify-center py-1 rounded-xl text-[#4B5563]"
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartItemCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold mt-0.5">Cart</span>
          </button>
        </div>
      </nav>
    </>
  );
}
