import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  FileText,
  LogOut,
  Search,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { CustomerProfile } from '../types';
import { Logo } from './Logo';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  cartItemCount: number;
  onOpenCart: () => void;
  onOpenLogin: () => void;
  onOpenAdminPortal: () => void;
  onResetHome: () => void;
  currentUser: CustomerProfile | null;
  onLogout: () => void;
  onOpenOrders: () => void;
  showSearch?: boolean;
  isAdminLoggedIn?: boolean;
}

export function Header({
  searchQuery,
  onSearchChange,
  cartItemCount,
  onOpenCart,
  onOpenLogin,
  onOpenAdminPortal,
  onResetHome,
  currentUser,
  onLogout,
  onOpenOrders,
  showSearch = true,
  isAdminLoggedIn = false,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  return (
    <header className="no-print sticky top-0 z-30 bg-[#F0FDFA] md:bg-white border-b border-[#E5E7EB]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 sm:gap-5 h-12 sm:h-16">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={onResetHome}
            className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-md py-1 shrink-0 cursor-pointer"
            aria-label="Near by Store home"
          >
            <Logo />
          </button>

          {/* Desktop / Tablet Full-Width Live Search Bar */}
          {showSearch ? (
            <div className="hidden md:flex flex-1 max-w-2xl">
              <div className="relative w-full">
                <Search
                  className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search groceries, atta, milk, tea, oil, detergent..."
                  aria-label="Search store products"
                  className="w-full h-10 pl-10 pr-9 bg-[#F4F6F8] border border-[#E5E7EB] rounded-lg text-sm text-[#111827] placeholder:text-[#6B7280] focus:bg-white focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827] rounded cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden md:flex flex-1" />
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {currentUser ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-lg hover:bg-[#F4F6F8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
                >
                  <User className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                  <span className="max-w-[110px] sm:max-w-[150px] truncate">
                    {currentUser.name}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#6B7280] transition-transform ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 bg-white border border-[#E5E7EB] rounded-lg shadow-lg py-1.5 z-40"
                  >
                    <div className="px-3.5 py-2 border-b border-[#F3F4F6]">
                      <p className="text-xs font-semibold text-[#111827] truncate">
                        {currentUser.name}
                      </p>
                      <p className="text-[11px] text-[#6B7280] tabular-nums truncate">
                        +91 {currentUser.mobile}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenOrders();
                      }}
                      className="w-full px-3.5 py-2 text-left text-sm text-[#111827] hover:bg-[#F4F6F8] flex items-center gap-2.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                      <span>My Orders / Invoices</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full px-3.5 py-2 text-left text-sm text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-lg hover:bg-[#F4F6F8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
              >
                <User className="w-4 h-4 text-[#4B5563]" aria-hidden="true" />
                <span className="hidden sm:inline">Customer Login</span>
                <span className="sm:hidden">Login</span>
              </button>
            )}

            <a
              href="#admin-portal"
              onClick={(e) => {
                e.preventDefault();
                onOpenAdminPortal();
              }}
              className="hidden md:inline-flex items-center px-2 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded"
            >
              <span className="hidden lg:inline">
                {isAdminLoggedIn ? 'Admin Dashboard' : 'Admin Portal'}
              </span>
              <span className="lg:hidden">
                {isAdminLoggedIn ? 'Dashboard' : 'Admin'}
              </span>
            </a>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open cart, ${cartItemCount} items`}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0D9488]"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <span
                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold bg-white text-[#0D9488] rounded tabular-nums"
                data-testid="cart-badge"
              >
                {cartItemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Flipkart-Style Search Bar Row */}
        {showSearch && (
          <div className="md:hidden pb-2.5 flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#0D9488] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search groceries, atta, milk, tea..."
                aria-label="Search store products"
                className="w-full h-10 pl-10 pr-8 bg-white border-[1.5px] border-[#0D9488]/70 rounded-xl text-sm text-[#111827] placeholder:text-[#6B7280] shadow-2xs focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <a
              href="#admin-portal"
              onClick={(e) => {
                e.preventDefault();
                onOpenAdminPortal();
              }}
              className="text-xs font-semibold text-[#0F766E] bg-white border border-[#99F6E4] rounded-xl px-2.5 h-10 inline-flex items-center whitespace-nowrap shrink-0"
            >
              {isAdminLoggedIn ? 'Dashboard' : 'Admin'}
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
