import { useState } from 'react';
import { Minus, Plus, Star } from 'lucide-react';
import { getDiscountPercent } from '../data/products';
import { Product } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface ProductCardProps {
  product: Product;
  quantityInCart: number;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onBuyNow: (product: Product) => void;
}

export function ProductCard({
  product,
  quantityInCart,
  onAddToCart,
  onUpdateQuantity,
  onBuyNow,
}: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const discountPercent = getDiscountPercent(product.mrp, product.sellingPrice);
  const savingsAmount = Math.max(0, product.mrp - product.sellingPrice);

  return (
    <article className="bg-white border border-[#E5E7EB] rounded-xl flex flex-col overflow-hidden hover:border-[#CBD5E1] hover:shadow-sm transition-all duration-150">
      {/* Clean Product Image Container */}
      <div className="relative aspect-[4/3] sm:aspect-[4/3] w-full bg-[#F8FAFC] border-b border-[#F3F4F6] overflow-hidden">
        {product.imageUrl && !imageError ? (
          <img
            src={product.imageUrl}
            alt={`${product.name} (${product.unit})`}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center"
            loading="lazy"
          />
        ) : (
          <ProductArtwork
            artworkKey={product.artworkKey}
            title={product.name}
            brand={product.brand}
            unit={product.unit}
          />
        )}

        {/* Discount Offer Badge */}
        {discountPercent > 0 && (
          <span className="absolute top-2 left-2 inline-flex items-center px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold tracking-tight bg-[#F59E0B] text-[#111827] rounded-md">
            {discountPercent}% OFF
          </span>
        )}

        {/* Bottom-Left Rating Overlay Pill (Flipkart Mobile/Web Card Pattern) */}
        <div className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 bg-white/95 border border-[#E5E7EB]/80 rounded-md shadow-2xs text-[11px] font-bold text-[#111827] tabular-nums">
          <span>{product.rating.toFixed(1)}</span>
          <Star
            className="w-3 h-3 fill-[#0D9488] text-[#0D9488]"
            aria-hidden="true"
          />
          <span className="font-medium text-[#6B7280]">
            ({product.ratingCount})
          </span>
        </div>
      </div>

      {/* Product Details */}
      <div className="p-2.5 sm:p-3.5 lg:p-4 flex-1 flex flex-col">
        {/* Bold Brand + Product Name */}
        <h3 className="text-[12px] sm:text-[14px] leading-snug line-clamp-2 min-h-[2.1rem] sm:min-h-[2.45rem] text-[#374151]">
          <span className="font-bold text-[#111827] uppercase tracking-tight">
            {product.brand}
          </span>{' '}
          <span>{product.name}</span>
        </h3>

        {/* Weight / Unit & Category */}
        <p className="text-[11px] sm:text-xs text-[#6B7280] mt-0.5 truncate">
          {product.unit} · {product.category}
        </p>

        {/* Flipkart-style Strikethrough MRP + Bold Selling Price + Offer */}
        <div className="mt-1.5 sm:mt-2.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          {product.mrp > product.sellingPrice && (
            <span className="text-[11px] sm:text-xs text-[#6B7280] line-through tabular-nums">
              ₹{product.mrp}
            </span>
          )}
          <span className="text-sm sm:text-lg font-bold text-[#111827] tabular-nums">
            ₹{product.sellingPrice}
          </span>
          {savingsAmount > 0 && (
            <span className="text-[10px] sm:text-xs font-semibold text-[#0D9488] tabular-nums whitespace-nowrap">
              Save ₹{savingsAmount}
            </span>
          )}
        </div>

        {/* Side-by-Side Compact Action Buttons */}
        <div className="mt-auto pt-2.5 sm:pt-3 grid grid-cols-2 gap-1.5 sm:gap-2">
          {quantityInCart === 0 ? (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="h-8 sm:h-9 px-1.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[#0D9488] bg-white border border-[#0D9488] rounded-lg hover:bg-[#0D9488]/5 transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            >
              <span className="sm:hidden">+ Add</span>
              <span className="hidden sm:inline">Add to Cart</span>
            </button>
          ) : (
            <div
              className="h-8 sm:h-9 flex items-center justify-between border border-[#0D9488] bg-[#F0FDFA] rounded-lg overflow-hidden"
              role="group"
              aria-label={`Quantity of ${product.name}`}
            >
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, quantityInCart - 1)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="w-6 sm:w-8 h-full flex items-center justify-center text-[#0D9488] hover:bg-[#0D9488]/10 transition-colors cursor-pointer"
              >
                <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" strokeWidth={2.5} />
              </button>
              <span className="text-xs sm:text-sm font-bold text-[#0F766E] tabular-nums">
                {quantityInCart}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, quantityInCart + 1)}
                aria-label={`Increase quantity of ${product.name}`}
                className="w-6 sm:w-8 h-full flex items-center justify-center text-[#0D9488] hover:bg-[#0D9488]/10 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" strokeWidth={2.5} />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onBuyNow(product)}
            className="h-8 sm:h-9 px-1.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#0D9488]"
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}
