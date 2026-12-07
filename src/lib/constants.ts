import type { HouseSlug, PlayerCategory } from "@/types/auction";

export const HOUSE_ARTWORK: Record<string, string> = {
  himadri: "/images/houses/himadri.jpg",
  mountain: "/images/houses/himadri.jpg",
  agni: "/images/houses/agni.jpg",
  flame: "/images/houses/agni.jpg",
  prithvi: "/images/houses/prithvi.jpg",
  shield: "/images/houses/prithvi.jpg",
  vajra: "/images/houses/vajra.jpg",
  zap: "/images/houses/vajra.jpg",
  samudra: "/images/houses/samudra.jpg",
  waves: "/images/houses/samudra.jpg",
  vayu: "/images/houses/vayu.jpg",
  wind: "/images/houses/vayu.jpg",
};

export const SPORTS_LIST = [
  "Cricket",
  "Football",
  "Basketball",
  "Volleyball",
  "Badminton",
  "Table Tennis",
  "Athletics",
  "Kabaddi",
  "Chess",
  "Kho-Kho",
] as const;

export const HOUSE_DEFINITIONS: Array<{
  id: string;
  slug: HouseSlug;
  name: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  emblem: string;
  captainName: string;
  captainEmail: string;
}> = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    slug: "himadri",
    name: "Himadri House",
    tagline: "Unbreakable Peaks • Relentless Precision",
    primaryColor: "#38BDF8",
    secondaryColor: "#0284C7",
    emblem: "mountain",
    captainName: "Aarav Sharma",
    captainEmail: "captain.himadri@niatcdu.edu",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    slug: "agni",
    name: "Agni House",
    tagline: "Ignite the Arena • Fearless Dominance",
    primaryColor: "#EF4444",
    secondaryColor: "#F97316",
    emblem: "flame",
    captainName: "Rohan Verma",
    captainEmail: "captain.agni@niatcdu.edu",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    slug: "prithvi",
    name: "Prithvi House",
    tagline: "Rooted Strength • Tactical Supremacy",
    primaryColor: "#10B981",
    secondaryColor: "#059669",
    emblem: "shield",
    captainName: "Ananya Reddy",
    captainEmail: "captain.prithvi@niatcdu.edu",
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    slug: "vajra",
    name: "Vajra House",
    tagline: "Strike Like Thunder • Speed & Power",
    primaryColor: "#8B5CF6",
    secondaryColor: "#6366F1",
    emblem: "zap",
    captainName: "Karthikeya Nair",
    captainEmail: "captain.vajra@niatcdu.edu",
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    slug: "samudra",
    name: "Samudra House",
    tagline: "Deep Strategy • Unstoppable Tide",
    primaryColor: "#06B6D4",
    secondaryColor: "#0EA5E9",
    emblem: "waves",
    captainName: "Meera Krishnan",
    captainEmail: "captain.samudra@niatcdu.edu",
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    slug: "vayu",
    name: "Vayu House",
    tagline: "Swift as the Wind • Championship Spirit",
    primaryColor: "#F59E0B",
    secondaryColor: "#FBBF24",
    emblem: "wind",
    captainName: "Vikramaditya Joshi",
    captainEmail: "captain.vayu@niatcdu.edu",
  },
];

export function formatPts(amount: number | null | undefined): string {
  const val = Number(amount ?? 0);
  return `${val.toLocaleString("en-IN")} PTS`;
}

export function formatCompactPts(amount: number | null | undefined): string {
  const val = Number(amount ?? 0);
  if (val >= 10000000) return `${(val / 10000000).toFixed(2)} Cr`;
  if (val >= 100000) return `${(val / 100000).toFixed(2)} L`;
  if (val >= 1000) return `${(val / 1000).toFixed(0)}K`;
  return `${val}`;
}

export function getCategoryLabel(cat: PlayerCategory | null | undefined): string {
  switch (cat) {
    case "A":
      return "Category A • Marquee";
    case "B":
      return "Category B • Pro";
    case "C":
      return "Category C • Emerging";
    default:
      return "Unassigned";
  }
}

export function generatePlayerAvatarSvg(name: string, accentHex = "#38BDF8"): string {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  const safeAccent = accentHex.replace("#", "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="440" viewBox="0 0 400 440">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0A132C"/>
        <stop offset="100%" stop-color="#030712"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="35%" r="55%">
        <stop offset="0%" stop-color="#${safeAccent}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#${safeAccent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="400" height="440" fill="url(#bg)"/>
    <rect width="400" height="440" fill="url(#glow)"/>
    <circle cx="200" cy="145" r="64" fill="#111D3D" stroke="#${safeAccent}" stroke-width="3"/>
    <path d="M90 365 C90 275 310 275 310 365 Z" fill="#111D3D" stroke="#${safeAccent}" stroke-width="3"/>
    <text x="200" y="162" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="44" fill="#F8FAFC">${initials}</text>
    <rect x="24" y="388" width="352" height="32" rx="6" fill="#0B1530" stroke="#F59E0B" stroke-opacity="0.6"/>
    <text x="200" y="409" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="13" letter-spacing="2" fill="#FBBF24">NIAT X CDU • STAR PLAYER</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
