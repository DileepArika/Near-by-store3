import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import { Product } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  editingProduct: Product | null;
  onSave: (productData: Omit<Product, 'id' | 'rating' | 'ratingCount'> & { id?: string }) => void;
}

async function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Could not read file'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxWidth = 400;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        // Fill white background before JPEG export so transparent PNGs render cleanly
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

export function ProductFormModal({
  isOpen,
  onClose,
  categories,
  editingProduct,
  onSave,
}: ProductFormModalProps) {
  const selectableCategories = categories.filter((c) => c !== 'All Items');

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState(selectableCategories[0] || 'Groceries & Staples');
  const [unit, setUnit] = useState('');
  const [mrp, setMrp] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setPreviewError(false);

    if (editingProduct) {
      setName(editingProduct.name);
      setBrand(editingProduct.brand);
      setCategory(editingProduct.category);
      setUnit(editingProduct.unit);
      setMrp(String(editingProduct.mrp));
      setSellingPrice(String(editingProduct.sellingPrice));
      setImageUrl(editingProduct.imageUrl || '');
    } else {
      setName('');
      setBrand('');
      setCategory(selectableCategories[0] || 'Groceries & Staples');
      setUnit('');
      setMrp('');
      setSellingPrice('');
      setImageUrl('');
    }
  }, [isOpen, editingProduct]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPreviewError(false);
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setImageUrl(dataUrl);
    } catch {
      const objectUrl = URL.createObjectURL(file);
      setImageUrl(objectUrl);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanUnit = unit.trim();
    const parsedMrp = Number(mrp);
    const parsedSelling = Number(sellingPrice);

    if (cleanName.length < 2) {
      setError('Please enter a valid Product Name.');
      return;
    }
    if (!category) {
      setError('Please select a Category.');
      return;
    }
    if (!cleanUnit) {
      setError('Please enter Weight / Unit (e.g., 500 g, 1 L).');
      return;
    }
    if (!Number.isFinite(parsedMrp) || parsedMrp <= 0) {
      setError('Please enter a valid MRP greater than ₹0.');
      return;
    }
    if (!Number.isFinite(parsedSelling) || parsedSelling <= 0) {
      setError('Please enter a valid Selling Price greater than ₹0.');
      return;
    }
    if (parsedSelling > parsedMrp) {
      setError('Selling Price cannot exceed MRP.');
      return;
    }

    const derivedBrand = brand.trim() || cleanName.split(' ')[0] || 'Near by Store';

    onSave({
      id: editingProduct?.id,
      name: cleanName,
      brand: derivedBrand,
      category,
      unit: cleanUnit,
      mrp: Math.round(parsedMrp),
      sellingPrice: Math.round(parsedSelling),
      imageUrl: imageUrl.trim() || undefined,
      artworkKey: editingProduct?.artworkKey,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div
        className="fixed inset-0 bg-[#111827]/45"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl bg-white border border-[#E5E7EB] rounded-lg shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E5E7EB] bg-[#F9FAFB] flex items-center justify-between">
          <h2
            id="product-form-title"
            className="text-base font-bold text-[#111827]"
          >
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product form"
            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#E5E7EB]/60 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs font-medium text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          {/* Photo Preview + Upload / URL Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start p-3.5 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg">
            <div className="sm:col-span-5 aspect-[4/3] bg-white border border-[#E5E7EB] rounded-md overflow-hidden flex items-center justify-center">
              {imageUrl && !previewError ? (
                <img
                  src={imageUrl}
                  alt={name || 'Product preview'}
                  referrerPolicy="no-referrer"
                  onError={() => setPreviewError(true)}
                  className="w-full h-full object-cover"
                />
              ) : editingProduct?.artworkKey && !imageUrl ? (
                <ProductArtwork
                  artworkKey={editingProduct.artworkKey}
                  title={name || editingProduct.name}
                  brand={brand || editingProduct.brand}
                  unit={unit || editingProduct.unit}
                />
              ) : (
                <div className="text-center p-3 text-[#6B7280]">
                  <ImagePlus className="w-6 h-6 mx-auto mb-1 text-[#9CA3AF]" />
                  <p className="text-[11px] font-medium">No photo selected</p>
                </div>
              )}
            </div>

            <div className="sm:col-span-7 space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Upload Item Photo
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0D9488] bg-white border border-[#0D9488] rounded-md hover:bg-[#F0FDFA] cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Choose File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl('');
                        setPreviewError(false);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="prod-image-url"
                  className="block text-xs font-semibold text-[#374151] mb-1"
                >
                  Or Image URL (Optional)
                </label>
                <input
                  id="prod-image-url"
                  type="text"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setPreviewError(false);
                  }}
                  placeholder={
                    imageUrl.startsWith('data:')
                      ? 'Local image uploaded'
                      : 'https://example.com/product.jpg'
                  }
                  className="w-full h-9 px-2.5 bg-white border border-[#E5E7EB] rounded-md text-xs text-[#111827] focus:outline-none focus:border-[#0D9488]"
                />
              </div>
            </div>
          </div>

          {/* Core Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="prod-name"
                className="block text-xs font-semibold text-[#374151] mb-1.5"
              >
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Organic Toor Dal"
                className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                required
              />
            </div>

            <div>
              <label
                htmlFor="prod-category"
                className="block text-xs font-semibold text-[#374151] mb-1.5"
              >
                Category *
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488]"
                required
              >
                {selectableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prod-unit"
                className="block text-xs font-semibold text-[#374151] mb-1.5"
              >
                Weight / Unit *
              </label>
              <input
                id="prod-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. 500 g, 1 L, Pack of 4"
                className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                required
              />
            </div>

            <div>
              <label
                htmlFor="prod-brand"
                className="block text-xs font-semibold text-[#374151] mb-1.5"
              >
                Brand (Optional)
              </label>
              <input
                id="prod-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. Tata Sampann"
                className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prod-mrp"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  MRP (₹) *
                </label>
                <input
                  id="prod-mrp"
                  type="number"
                  min="1"
                  step="1"
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                  placeholder="220"
                  className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="prod-selling"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Selling Price (₹) *
                </label>
                <input
                  id="prod-selling"
                  type="number"
                  min="1"
                  step="1"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  placeholder="189"
                  className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                  required
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#E5E7EB] rounded-lg hover:bg-[#F4F6F8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
            >
              {editingProduct ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
