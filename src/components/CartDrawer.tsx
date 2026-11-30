import { useEffect } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartItem } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onProceedToCheckout: () => void;
}

const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 25;

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.sellingPrice * item.quantity,
    0
  );
  const totalMrp = items.reduce(
    (sum, item) => sum + item.product.mrp * item.quantity,
    0
  );
  const totalSavings = Math.max(0, totalMrp - subtotal);
  const qualifiesFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0;
  const deliveryFee = qualifiesFreeDelivery ? 0 : DELIVERY_FEE;
  const grandTotal = subtotal + deliveryFee;
  const amountForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progressPercent = Math.min(
    100,
    Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#111827]/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#E5E7EB] shadow-xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h2
              id="cart-drawer-title"
              className="text-lg font-bold text-[#111827]"
            >
              Your Cart
            </h2>
            <span className="text-sm font-medium text-[#6B7280] tabular-nums">
              ({totalItems} {totalItems === 1 ? 'item' : 'items'})
            </span>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs font-medium text-[#6B7280] hover:text-[#DC2626] px-2 py-1 rounded cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart drawer"
              className="p-2 text-[#4B5563] hover:text-[#111827] hover:bg-[#F4F6F8] rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Free Delivery Progress Bar */}
        {items.length > 0 && (
          <div className="px-5 py-3 bg-[#F4F6F8] border-b border-[#E5E7EB]">
            <p className="text-xs font-medium text-[#111827] tabular-nums">
              {qualifiesFreeDelivery
                ? 'Your order qualifies for free neighborhood delivery.'
                : `Add ₹${amountForFreeDelivery} more for free neighborhood delivery.`}
            </p>
            <div className="mt-2 h-1.5 w-full bg-[#E5E7EB] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0D9488] transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-14 h-14 rounded-full bg-[#F4F6F8] border border-[#E5E7EB] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#6B7280]" />
              </div>
              <h3 className="text-base font-semibold text-[#111827]">
                Your cart is empty
              </h3>
              <p className="text-sm text-[#6B7280] mt-1 max-w-xs">
                Add staples, dairy, beverages, or household items from Near by Store to start your order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
              >
                Browse Store Items
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E7EB]">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="py-4 first:pt-1 flex gap-3.5">
                  {/* Thumbnail */}
                  <div className="w-20 h-16 bg-[#F8FAFC] border border-[#E5E7EB] rounded-md overflow-hidden shrink-0">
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

                  {/* Item Info & Controls */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#111827] leading-snug line-clamp-2">
                        {product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.name} from cart`}
                        className="p-1 text-[#6B7280] hover:text-[#DC2626] rounded transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[#6B7280] mt-0.5">{product.unit}</p>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {/* Quantity Stepper */}
                      <div
                        className="inline-flex items-center border border-[#E5E7EB] rounded-md bg-white"
                        role="group"
                        aria-label={`Adjust quantity for ${product.name}`}
                      >
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                          aria-label={`Decrease ${product.name}`}
                          className="w-8 h-8 flex items-center justify-center text-[#374151] hover:bg-[#F4F6F8] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-[#111827] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(product.id, quantity + 1)}
                          aria-label={`Increase ${product.name}`}
                          className="w-8 h-8 flex items-center justify-center text-[#374151] hover:bg-[#F4F6F8] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Line Item Price */}
                      <div className="text-right">
                        <div className="text-sm font-bold text-[#111827] tabular-nums">
                          ₹{product.sellingPrice * quantity}
                        </div>
                        {product.mrp > product.sellingPrice && (
                          <div className="text-[11px] text-[#6B7280] line-through tabular-nums">
                            ₹{product.mrp * quantity}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary & Checkout Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#E5E7EB] bg-white px-5 py-4 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#4B5563]">
                <span>Itemized Subtotal</span>
                <span className="font-medium text-[#111827] tabular-nums">
                  ₹{subtotal}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#4B5563]">
                <span>Neighborhood Delivery</span>
                <span
                  className={`font-medium tabular-nums ${
                    deliveryFee === 0 ? 'text-[#0D9488]' : 'text-[#111827]'
                  }`}
                >
                  {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                </span>
              </div>
              {totalSavings > 0 && (
                <div className="flex items-center justify-between text-[#0D9488]">
                  <span>Total MRP Savings</span>
                  <span className="font-semibold tabular-nums">
                    -₹{totalSavings}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between text-base font-bold text-[#111827]">
                <span>Total Payable</span>
                <span className="tabular-nums">₹{grandTotal}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full h-11 px-4 flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0D9488]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
