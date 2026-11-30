import { Category } from '../types';

interface CategoryBarProps {
  categories: Category[];
  selectedCategory: Category;
  onSelectCategory: (category: Category) => void;
  categoryCounts: Record<string, number>;
}

export function CategoryBar({
  categories,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
}: CategoryBarProps) {
  return (
    <nav
      aria-label="Product categories"
      className="no-print bg-white border-b border-[#E5E7EB]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2.5">
          {categories.map((category) => {
            const isActive = selectedCategory === category;
            const count = categoryCounts[category] ?? 0;

            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                  isActive
                    ? 'bg-[#0D9488] text-white border-[#0D9488]'
                    : 'bg-white text-[#374151] border-[#E5E7EB] hover:bg-[#F4F6F8] hover:text-[#111827]'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`text-xs tabular-nums ${
                    isActive ? 'text-white/90' : 'text-[#6B7280]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
