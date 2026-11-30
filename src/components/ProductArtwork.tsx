import { ArtworkKey } from '../types';

interface ProductArtworkProps {
  artworkKey?: ArtworkKey;
  title: string;
  brand: string;
  unit: string;
}

export function ProductArtwork({ artworkKey, title, brand, unit }: ProductArtworkProps) {
  switch (artworkKey) {
    case 'butter':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={title}>
          <rect width="320" height="240" fill="#F8FAFC" />
          <ellipse cx="160" cy="192" rx="92" ry="12" fill="#E2E8F0" />
          {/* Butter carton */}
          <rect x="64" y="84" width="192" height="104" rx="8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
          <rect x="64" y="84" width="192" height="30" rx="8" fill="#DC2626" />
          <rect x="64" y="102" width="192" height="12" fill="#DC2626" />
          <text x="160" y="105" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700" fontFamily="Inter, sans-serif">
            AMUL BUTTER
          </text>
          <rect x="86" y="128" width="148" height="44" rx="5" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="1.5" />
          <text x="160" y="148" textAnchor="middle" fill="#111827" fontSize="13" fontWeight="700" fontFamily="Inter, sans-serif">
            Pasteurised Salted
          </text>
          <text x="160" y="164" textAnchor="middle" fill="#B45309" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
            UTTERLY BUTTERLY · 500 g
          </text>
        </svg>
      );

    case 'biscuits':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={title}>
          <rect width="320" height="240" fill="#F8FAFC" />
          <ellipse cx="160" cy="194" rx="90" ry="11" fill="#E2E8F0" />
          {/* Biscuit value pack */}
          <rect x="68" y="68" width="184" height="120" rx="10" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
          <rect x="68" y="68" width="52" height="120" rx="10" fill="#FFFFFF" />
          <rect x="108" y="68" width="12" height="120" fill="#FFFFFF" />
          <line x1="120" y1="68" x2="120" y2="188" stroke="#DC2626" strokeWidth="3" />
          <rect x="134" y="90" width="102" height="52" rx="6" fill="#DC2626" />
          <text x="185" y="116" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="800" fontFamily="Inter, sans-serif">
            Parle-G
          </text>
          <text x="185" y="133" textAnchor="middle" fill="#FEF08A" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">
            GOLD · 1 KG
          </text>
          {/* Decorative biscuit shape */}
          <rect x="78" y="102" width="32" height="52" rx="4" fill="#F59E0B" opacity="0.25" />
          <circle cx="88" cy="116" r="2" fill="#92400E" />
          <circle cx="99" cy="116" r="2" fill="#92400E" />
          <circle cx="88" cy="128" r="2" fill="#92400E" />
          <circle cx="99" cy="128" r="2" fill="#92400E" />
          <circle cx="88" cy="140" r="2" fill="#92400E" />
          <circle cx="99" cy="140" r="2" fill="#92400E" />
          <text x="185" y="168" textAnchor="middle" fill="#78350F" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
            Original Glucose Biscuits
          </text>
        </svg>
      );

    case 'coffee':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={title}>
          <rect width="320" height="240" fill="#F8FAFC" />
          <ellipse cx="160" cy="196" rx="64" ry="10" fill="#E2E8F0" />
          {/* Coffee stand-up pouch */}
          <path d="M106 46H214L222 186C222 190 218 194 214 194H106C102 194 98 190 98 186L106 46Z" fill="#451A03" />
          <rect x="106" y="46" width="108" height="14" fill="#78350F" />
          <rect x="114" y="76" width="92" height="72" rx="8" fill="#15803D" />
          <text x="160" y="106" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="Inter, sans-serif">
            BRU
          </text>
          <text x="160" y="124" textAnchor="middle" fill="#FDE68A" fontSize="10" fontWeight="600" fontFamily="Inter, sans-serif">
            INSTANT COFFEE
          </text>
          <text x="160" y="139" textAnchor="middle" fill="#DCFCE7" fontSize="9.5" fontWeight="500" fontFamily="Inter, sans-serif">
            Rich Aroma · 200 g
          </text>
          {/* Coffee cup silhouette */}
          <path d="M142 162H178C178 174 170 180 160 180C150 180 142 174 142 162Z" fill="#D97706" />
        </svg>
      );

    case 'dishwash':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={title}>
          <rect width="320" height="240" fill="#F8FAFC" />
          <ellipse cx="160" cy="198" rx="56" ry="9" fill="#E2E8F0" />
          {/* Flip cap */}
          <rect x="147" y="34" width="26" height="16" rx="3" fill="#0D9488" />
          <rect x="142" y="48" width="36" height="9" rx="2" fill="#115E59" />
          {/* Bottle body */}
          <path d="M138 57H182L200 84V186C200 192 195 196 189 196H131C125 196 120 192 120 186V84L138 57Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
          <rect x="128" y="94" width="64" height="72" rx="6" fill="#FFFFFF" />
          <rect x="128" y="94" width="64" height="24" rx="6" fill="#DC2626" />
          <text x="160" y="111" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800" fontFamily="Inter, sans-serif">
            Vim
          </text>
          <text x="160" y="134" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
            Lemon Gel
          </text>
          <circle cx="160" cy="150" r="8" fill="#FDE047" stroke="#16A34A" strokeWidth="1.5" />
          <text x="160" y="182" textAnchor="middle" fill="#713F12" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">
            750 ml
          </text>
        </svg>
      );

    case 'soap':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={title}>
          <rect width="320" height="240" fill="#F8FAFC" />
          <ellipse cx="160" cy="192" rx="94" ry="11" fill="#E2E8F0" />
          {/* Multi-pack box */}
          <rect x="74" y="72" width="172" height="114" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="74" y="72" width="172" height="18" rx="10" fill="#0284C7" />
          <rect x="74" y="82" width="172" height="8" fill="#0284C7" />
          <text x="160" y="122" textAnchor="middle" fill="#0F172A" fontSize="22" fontWeight="700" fontFamily="Inter, sans-serif">
            Dove
          </text>
          <text x="160" y="142" textAnchor="middle" fill="#475569" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
            Cream Beauty Bathing Bar
          </text>
          {/* Golden dove silhouette */}
          <path d="M148 158C154 150 166 150 173 157C167 161 157 163 148 158Z" fill="#D97706" />
          <rect x="116" y="166" width="88" height="14" rx="3" fill="#E0F2FE" />
          <text x="160" y="176" textAnchor="middle" fill="#0369A1" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
            PACK OF 4 · 400 g
          </text>
        </svg>
      );

    case 'coconut_oil':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={title}>
          <rect width="320" height="240" fill="#F8FAFC" />
          <ellipse cx="160" cy="198" rx="54" ry="9" fill="#E2E8F0" />
          {/* Blue cap */}
          <rect x="148" y="34" width="24" height="14" rx="3" fill="#1D4ED8" />
          {/* Classic blue bottle */}
          <path d="M138 48H182L194 76V186C194 192 189 196 183 196H137C131 196 126 192 126 186V76L138 48Z" fill="#0284C7" />
          <rect x="132" y="88" width="56" height="82" rx="6" fill="#FFFFFF" />
          <text x="160" y="110" textAnchor="middle" fill="#1E3A8A" fontSize="11" fontWeight="800" fontFamily="Inter, sans-serif">
            Parachute
          </text>
          <text x="160" y="124" textAnchor="middle" fill="#0D9488" fontSize="9" fontWeight="700" fontFamily="Inter, sans-serif">
            100% PURE
          </text>
          {/* Coconut half graphic */}
          <circle cx="160" cy="144" r="11" fill="#78350F" />
          <circle cx="160" cy="144" r="7" fill="#F8FAFC" />
          <text x="160" y="165" textAnchor="middle" fill="#334155" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">
            500 ml
          </text>
        </svg>
      );

    default:
      return (
        <div className="w-full h-full bg-[#F8FAFC] flex flex-col items-center justify-center p-4 text-center">
          <span className="text-xs font-semibold text-[#0D9488] tracking-wide">{brand}</span>
          <span className="text-sm font-semibold text-[#111827] mt-1 line-clamp-2">{title}</span>
          <span className="text-xs text-[#6B7280] mt-1">{unit}</span>
        </div>
      );
  }
}
