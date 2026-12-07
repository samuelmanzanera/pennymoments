// ---------------------------------------------------------------------------
// Receipt parsing — pure TypeScript, no native imports.
//
// Input: OCR text lines (Vision, on-device). Output: a structured draft
// (merchant, date, line items) and a pre-grouped categorization, one group
// per budget category, ready to be registered as one expense per group.
//
// French grocery tickets are noisy; every extraction is heuristic and the
// confirmation screen lets the user fix anything in one tap.
// ---------------------------------------------------------------------------

import { matchCategoryName, normalizeText } from "@/lib/voice/parse";

export interface ReceiptLine {
  text: string;
  y: number;
}

export interface ReceiptItem {
  name: string;
  price: number;
}

export interface ReceiptGroup {
  /** Exact name of one of the user's categories, or null. */
  categoryName: string | null;
  /** Proposed new category when none matches, or null. */
  newCategoryName: string | null;
  amount: number;
  items: ReceiptItem[];
}

export interface ReceiptDraft {
  merchant: string | null;
  /** ISO yyyy-mm-dd, or null (falls back to today in the UI). */
  date: string | null;
  /** Total printed on the ticket, when found (may exceed the sum of items). */
  total: number | null;
  items: ReceiptItem[];
  groups: ReceiptGroup[];
  /** Lines we could not turn into an item+price (shown for transparency). */
  unparsedCount: number;
}

// ---------------------------------------------------------------------------
// Noise: receipt scaffolding lines. Kept for total/date/merchant extraction,
// never treated as purchase lines.
// ---------------------------------------------------------------------------

const NOISE =
  /\b(total|sous[- ]?total|tva|ht\b|ttc\b|carte|club|fideli?t[ée]|especes|esp[èe]ces|cb\b|visa|mastercard|contact|paiement|rendu|avoir|remise|reduc|coupon|points?|ticket|caissier|magasin|ouvert|ferm[ée]|merci|[àa] bient[ôo]t|article[sx]?|nb\s*d|quittanc|change|solde|recharge|bon d'achat|offre|pass\s+primo)\b/i;

const STORE_NAMES = [
  "carrefour",
  "carrefour city",
  "carrefour market",
  "carrefour express",
  "carrefour contact",
  "leclerc",
  "e\\.leclerc",
  "lidl",
  "aldi",
  "auchan",
  "intermarch[ée]",
  "super u",
  "syst[èe]me u",
  "u express",
  "monoprix",
  "monop'",
  "casino",
  "franprix",
  "naturalia",
  "biocoop",
  "la vie claire",
  "picard",
  "grand frais",
  "action",
  "norma",
  "noz",
  "g20",
  "sherpa",
  "spar",
  "vival",
  "tulipes",
  "cora",
  "match",
  "carrefour ooshop",
  "chronodrive",
  "auchan drive",
  "carrefour drive",
  "e\.leclerc drive",
];

const ITEM_COUNT_PREFIX = /^\s*\d+\s*[xX×*]\s*/;
/**
 * Price proof: a number ending the line either carries an explicit currency /
 * grade suffix (A/B/C, € — French tickets print "1,35 A") or a decimal part
 * ("4,13"). A bare trailing integer ("… X40") is a quantity, not a price.
 */
const PRICE_WITH_SUFFIX = /(\d+)(?:[.,](\d{1,2}))?\s*(?:€|\u20ac|EUR)\s*$/i;
const PRICE_WITH_GRADE = /(\d+)(?:[.,](\d{1,2}))?\s*[ABC]\s*$/;
const PRICE_DECIMAL = /(\d+)[.,](\d{1,2})\s*$/;
const DATE_LINE = /\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\b/;
const TIME_LINE = /\b\d{1,2}[:h]\d{2}\b/i;

/** Amounts that are clearly not prices (codes, counts). */
function plausiblePrice(value: number): boolean {
  return value > 0.03 && value < 5000;
}

function priceFromCaptures(intPart: string, cents?: string): number | null {
  const value = Number(intPart);
  if (!Number.isFinite(value) || !plausiblePrice(value)) return null;
  if (!cents) return value;
  return value + Number(cents.padEnd(2, "0").slice(0, 2)) / 100;
}

/** Returns the price of a line when it ends with a provable price. */
function linePrice(line: string): number | null {
  for (const re of [PRICE_WITH_SUFFIX, PRICE_WITH_GRADE, PRICE_DECIMAL]) {
    const match = line.match(re);
    if (!match) continue;
    const price = priceFromCaptures(match[1], match[2]);
    if (price != null) return price;
  }
  return null;
}

/**
 * Cleans a purchase name: strips leading quantity fragments ("2 x", "1,09")
 * so a "2 x 1,09  2,18" line keeps only the product words.
 */
function cleanItemName(name: string): string {
  const tokens = name.trim().split(/\s+/).filter(Boolean);
  let i = 0;
  while (i < tokens.length && /^[\dxX×*,.\s]+$/.test(tokens[i])) i += 1;
  return tokens.slice(i).join(" ").trim();
}

function hasAlphaContent(text: string): boolean {
  return (text.match(/[a-zA-ZÀ-ÿ]/g) ?? []).length >= 2;
}

// ---------------------------------------------------------------------------
// Product → generic category buckets. Keys are accent-free substrings, matched
// against the normalized item name. The buckets then snap to the user's
// existing categories (accent-insensitive), else propose a new category.
// ---------------------------------------------------------------------------

interface Bucket {
  label: string;
  keywords: string[];
}

const BUCKETS: Bucket[] = [
  {
    label: "Bébé",
    keywords: [
      "couche",
      "couches",
      "biberon",
      "tetine",
      "tétine",
      "lingette",
      "pate a modeler",
      "jouet",
      "1er age",
      "1er [âa]ge",
      "infantil",
      "pueric",
      "baby",
      "gamel",
      "bl[ée]di",
      "bodin",
      "hpp",
      "ddm",
      "daidou",
      "candia baby",
      "croissance",
    ],
  },
  {
    label: "Hygiène & beauté",
    keywords: [
      "dentifrice",
      "savon",
      "shampooing",
      "shampoing",
      "gel douch",
      "douch",
      "deodorant",
      "d[ée]odorant",
      "papier toilette",
      "mouchoir",
      "rasoir",
      "coton",
      "serviette hygi",
      "tampon",
      "maquill",
      "mascara",
      "creme visage",
      "bain",
      "couches culotte",
      "oreiller",
      "soin du corps",
      "brosse a dents",
      "dentif",
      "gel hydro",
    ],
  },
  {
    label: "Maison",
    keywords: [
      "lessive",
      "vaisselle",
      "eponge",
      "[ée]ponge",
      "sac poubelle",
      "poubelle",
      "alu",
      "papier alu",
      "film plast",
      "essuie-tout",
      "torchon",
      "ampoule",
      "p piles",
      "pile",
      "batterie",
      "nettoyant",
      "javel",
      "balai",
      "miel ?le",
      "assoupl",
      "friteuse",
      "poussi",
    ],
  },
  {
    label: "Santé",
    keywords: [
      "doliprane",
      "paracetamol",
      "m[ée]dicam",
      "vitamine",
      "smecta",
      "sirop",
      "pansement",
      "thermometre",
      "thermom[èe]tre",
      "masque",
      "comprime",
      "gellule",
      "gelule",
      "spasfon",
    ],
  },
  {
    label: "Alimentation",
    keywords: [
      "lait",
      "pain",
      "brioche",
      "beurre",
      "yaour",
      "fromage",
      "emmental",
      "oeuf",
      "[œo]euf",
      "legum",
      "tomate",
      "salade",
      "carotte",
      "pomme",
      "banane",
      "orange",
      "fruit",
      "poulet",
      "boeuf",
      "veau",
      "porc",
      "viande",
      "merguez",
      "poisson",
      "saumon",
      "thon",
      "pate",
      "riz",
      "farine",
      "sucre",
      "caf[ée]",
      "the",
      "th[ée]",
      "cereal",
      "biscuit",
      "chocolat",
      "nutella",
      "eau ",
      "eaux",
      "bouteille",
      "jus",
      "soda",
      "coca",
      "biere",
      "bi[èe]re",
      "vin",
      "huile",
      "sel",
      "pates",
      "chips",
      "compote",
      "conserve",
      "sardine",
      "creme fraich",
      "margarine",
      "petit dej",
      "charcut",
      "jambon",
      "lardon",
      "pizzas",
      "pizza",
      "quiche",
      "gateau",
      "g[âa]teau",
      "surgel",
      "glace",
      "kefir",
      "laitier",
      "sandwich",
      "soupe",
      "potage",
      "kiri",
      "vache qui rit",
      "minis",
      "bounty",
      "twix",
      "kitkat",
      "mars",
      "bonbon",
      "miel",
      "confitur",
      "sauce",
      "mayonnaise",
      "ketchup",
      "moutarde",
      "vinaigre",
      "levure",
      "poudre",
      "noix",
      "amande",
      "olive",
      "cornichon",
      "olives",
      "pain de mie",
      "baguette",
      "croissant",
      "croustillant",
      "radis",
      "courgett",
      "poireau",
      "champignon",
      "citron",
      "fraise",
      "melon",
      "raisin",
      "pamplemousse",
      "mangue",
      "ananas",
      "peche",
      "pruneau",
      "beaufort",
      "camembert",
      "comte",
      "morbier",
      "raclette",
      "feta",
      "mozzarella",
      "lardon",
      "crevette",
      "moule",
      "hach",
      "croustill",
      "burette",
      "yaourt",
      "yeaourt",
      "dessert lacte",
      "flan",
      "entremet",
    ],
  },
];

const DEFAULT_BUCKETS = ["Alimentation", "Courses"];

/**
 * Finds a bucket for an item name (accent-free substring match), then snaps
 * the bucket to one of the user's existing categories.
 */
function categorizeItem(
  name: string,
  categoryNames: string[],
): { categoryName: string | null; newCategoryName: string | null } {
  const normalized = normalizeText(name);
  let bucket: Bucket | null = null;
  for (const b of BUCKETS) {
    for (const keyword of b.keywords) {
      if (normalized.includes(normalizeText(keyword))) {
        bucket = b;
        break;
      }
    }
    if (bucket) break;
  }

  if (bucket) {
    const direct = matchCategoryName(bucket.label, categoryNames);
    if (direct) return { categoryName: direct, newCategoryName: null };
    // The user may name the same idea differently ("Courses" vs
    // "Alimentation") — try the generic fallbacks before proposing new.
    for (const fallback of DEFAULT_BUCKETS) {
      const aliased = matchCategoryName(fallback, categoryNames);
      if (aliased) return { categoryName: aliased, newCategoryName: null };
    }
    return { categoryName: null, newCategoryName: bucket.label };
  }

  // No product keyword: an exact-ish category name in the item name wins
  // ("COURS SANTE" on a pharmacy ticket), else the default bucket.
  const named = matchCategoryName(name, categoryNames);
  if (named) return { categoryName: named, newCategoryName: null };

  for (const fallback of DEFAULT_BUCKETS) {
    const direct = matchCategoryName(fallback, categoryNames);
    if (direct) return { categoryName: direct, newCategoryName: null };
    return { categoryName: null, newCategoryName: fallback };
  }
  return { categoryName: null, newCategoryName: null };
}

// ---------------------------------------------------------------------------
// Merchant & date
// ---------------------------------------------------------------------------

function findMerchant(lines: ReceiptLine[]): string | null {
  // Known store name anywhere on the ticket wins (most reliable signal).
  for (const line of lines) {
    const t = normalizeText(line.text);
    for (const store of STORE_NAMES) {
      const pattern = new RegExp(`(?:^|\\s)(?:supermarche\\s+|market\\s+|hyper\\s+)?(${store})\\b`);
      const match = t.match(pattern);
      if (match) {
        const found = match[1];
        // Title-case the store name for display.
        return found
          .split(" ")
          .map((w) => (w.length > 2 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
          .join(" ")
          .replace(/^E\.leclerc$/i, "E.Leclerc");
      }
    }
  }
  // Otherwise the first short, mostly-alphabetic line (store headers are at
  // the top = highest y).
  const sorted = [...lines].sort((a, b) => b.y - a.y);
  for (const line of sorted.slice(0, 4)) {
    const text = line.text.trim();
    const letters = text.replace(/[^a-zA-ZÀ-ÿ]/g, "");
    if (
      text.length >= 3 &&
      text.length <= 28 &&
      letters.length >= text.length * 0.6 &&
      !NOISE.test(text)
    ) {
      return text
        .split(/\s+/)
        .slice(0, 3)
        .map((w) => (w.length > 2 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
        .join(" ");
    }
  }
  return null;
}

const MONTHS_MAP: Record<string, number> = {
  jan: 0,
  fev: 1,
  mars: 2,
  avr: 3,
  mai: 4,
  juin: 5,
  juil: 6,
  aout: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function findDate(lines: ReceiptLine[]): string | null {
  for (const line of lines) {
    const text = line.text;
    // 07/12/26 · 07.12.2026 · 07-12-2026
    const numeric = text.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/);
    if (numeric) {
      const day = Number(numeric[1]);
      const month = Number(numeric[2]);
      let year = Number(numeric[3]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        if (year < 100) year += 2000;
        if (year >= 2020 && year <= 2100) {
          return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        }
      }
    }
    // 07 DEC 26 · 7 JANV 2026
    const monthWord = text.match(
      /\b(\d{1,2})\s*(janv?|f[ée]v|f[ée]vr?|mars|avr?|mai|juin|juil|juillet|ao[ûu]t|sept?|oct|nov|d[ée]c)\b\s*(\d{2,4})?/i,
    );
    if (monthWord) {
      const key = normalizeText(monthWord[2]).slice(0, 4);
      const monthKey = Object.keys(MONTHS_MAP).find((m) => key.startsWith(m));
      if (monthKey) {
        const day = Number(monthWord[1]);
        const today = new Date();
        let year = monthWord[3] ? Number(monthWord[3]) : today.getFullYear();
        if (year < 100) year += 2000;
        const month = MONTHS_MAP[monthKey];
        if (day >= 1 && day <= 31 && year >= 2020 && year <= 2100) {
          return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        }
      }
    }
  }
  return null;
}

function findTotal(lines: ReceiptLine[]): number | null {
  let total: number | null = null;
  for (const line of lines) {
    if (!/\btotal\b/i.test(line.text)) continue;
    const prices = [...line.text.matchAll(/(\d+(?:[.,]\d{1,2})?)/g)];
    if (prices.length === 0) continue;
    const last = Number(prices[prices.length - 1][1].replace(",", "."));
    if (plausiblePrice(last)) total = last; // keep scanning: "TOTAL TTC" wins
  }
  return total;
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------

export function parseReceipt(lines: ReceiptLine[], categoryNames: string[]): ReceiptDraft {
  const sorted = [...lines]
    .map((l) => ({ ...l, text: l.text.replace(/\s+/g, " ").trim() }))
    .filter((l) => l.text.length > 0)
    .sort((a, b) => b.y - a.y); // top of the receipt first

  const merchant = findMerchant(sorted);
  const date = findDate(sorted);
  const total = findTotal(sorted);

  const items: ReceiptItem[] = [];
  let unparsedCount = 0;
  let capped = false;
  /** A product name seen on a line without a price (name/price often print
   * on separate lines); the next price-bearing line claims it. */
  let pendingName: string | null = null;

  for (const line of sorted) {
    if (NOISE.test(line.text)) continue;
    if (items.length >= 40) {
      capped = true;
      break;
    }

    // Price first: "1,20", "4,13", "9,99 B" are often printed alone, on their
    // own line, right under the product name.
    const price = linePrice(line.text);
    if (price != null) {
      // This line carries a price. Its own product words win; otherwise the
      // pending name line ("2 x 1,09  2,18 A" under "LAIT DEMI-ECREME 6X1L",
      // or a bare "4,13" under "TOMATES GRAPPE 1,2 KG") is claimed.
      const stripped = line.text.replace(ITEM_COUNT_PREFIX, "");
      const priceMatch =
        line.text.match(PRICE_WITH_SUFFIX) ??
        line.text.match(PRICE_WITH_GRADE) ??
        line.text.match(PRICE_DECIMAL);
      let name = cleanItemName(stripped.slice(0, priceMatch!.index));
      if (!hasAlphaContent(name) && pendingName) name = pendingName;
      pendingName = null;
      if (!hasAlphaContent(name)) {
        unparsedCount += 1;
        continue;
      }
      items.push({ name, price });
      continue;
    }

    // No price here: a product name line is a candidate for the next
    // price-bearing line; pure numbers/dates are just noise.
    if (hasAlphaContent(line.text) && !DATE_LINE.test(line.text) && !TIME_LINE.test(line.text)) {
      pendingName = cleanItemName(line.text.replace(ITEM_COUNT_PREFIX, ""));
      if (!hasAlphaContent(pendingName)) pendingName = null;
    }
    unparsedCount += 1;
  }
  if (capped) unparsedCount += 1;

  // Group items by resolved category, preserving first-appearance order.
  const groupsByKey = new Map<string, ReceiptGroup>();
  const groups: ReceiptGroup[] = [];
  for (const item of items) {
    const { categoryName, newCategoryName } = categorizeItem(item.name, categoryNames);
    const key = categoryName ?? `new:${newCategoryName ?? "?"}`;
    let group = groupsByKey.get(key);
    if (!group) {
      group = { categoryName, newCategoryName, amount: 0, items: [] };
      groupsByKey.set(key, group);
      groups.push(group);
    }
    group.amount += item.price;
    group.items.push(item);
  }

  // Unknown-bucket leftovers land in the first group (usually Courses).
  if (groups.length > 0) {
    const uncategorized = groupsByKey.get("new:?");
    if (uncategorized && groups.length > 1) {
      const first = groups[0] === uncategorized ? groups[1] : groups[0];
      first.amount += uncategorized.amount;
      first.items.push(...uncategorized.items);
      groups.splice(groups.indexOf(uncategorized), 1);
      groupsByKey.delete("new:?");
    }
  }

  return { merchant, date, total, items, groups, unparsedCount };
}

/** "12,4" → 12,40 display-safe round to cents. */
export function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}
