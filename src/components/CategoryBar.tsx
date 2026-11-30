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
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar snap-x">
          {categories.map((category) => {
            const isActive = selectedCategory === category;
            const count = categoryCounts[category] ?? 0;

            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                aria-pressed={isActive}
                className={`snap-start relative inline-flex items-center gap-1.5 py-2.5 sm:py-3 text-xs sm:text-sm whitespace-nowrap shrink-0 border-b-[2.5px] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                  isActive
                    ? 'border-[#0D9488] text-[#0D9488] font-bold'
                    : 'border-transparent text-[#4B5563] hover:text-[#111827] font-medium'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`hidden sm:inline text-[11px] tabular-nums ${
                    isActive ? 'text-[#0D9488]/80' : 'text-[#9CA3AF]'
                  }`}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
