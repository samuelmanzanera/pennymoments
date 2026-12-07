// ---------------------------------------------------------------------------
// Transcript → structured expense parsing. Pure TypeScript (no native imports)
// so it runs on every platform and can be unit-tested.
// ---------------------------------------------------------------------------

import type { CategoryContext, VoiceExpenseDraft } from "./types";
import { CATEGORY_CATALOG } from "./types";

/** Lowercases and strips accents so "Boulangerie" ≈ "boulangeri". */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Edit distance between two short strings (dynamic programming). */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a) return b.length;
  if (!b) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Similarity between two strings, 0..1 (1 = identical). */
export function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

/**
 * Matches a spoken category against the existing budget categories.
 * Exact (accent-insensitive) match first, then word-boundary inclusion, then a
 * fuzzy pass: articulation / transcription glitches ("boulengri", "restorant")
 * must reuse an existing category instead of creating a near-duplicate.
 */
export function matchCategoryName(
  spoken: string | null | undefined,
  categoryNames: string[],
): string | null {
  if (!spoken || categoryNames.length === 0) return null;
  const needle = normalizeText(spoken);
  if (!needle) return null;

  const byName = new Map(categoryNames.map((n) => [normalizeText(n), n] as const));
  const exact = byName.get(needle);
  if (exact) return exact;

  // Inclusion: the spoken category contains (or is contained in) an existing name.
  for (const [norm, original] of byName) {
    if (!norm) continue;
    if (needle.includes(norm) || norm.includes(needle)) return original;
  }

  // Fuzzy pass: only meaningful words (≥5 chars) that keep the same initial
  // letter — glitches rarely change the first consonant. Long words tolerate
  // more edits than short ones.
  let best: { name: string; score: number } | null = null;
  for (const word of needle.split(" ")) {
    if (word.length < 5) continue;
    const minScore = word.length >= 7 ? 0.72 : 0.8;
    for (const [norm, original] of byName) {
      for (const target of [norm, ...norm.split(" ")]) {
        if (target.length < 5 || target[0] !== word[0]) continue;
        const score = similarity(word, target);
        if (score >= minScore && (!best || score > best.score)) best = { name: original, score };
      }
    }
  }
  return best?.name ?? null;
}

/**
 * Extracts the last balanced JSON object from an LLM answer. Small instruct
 * models sometimes emit reasoning or markdown around the payload, so we scan
 * for the final complete `{ ... }` block.
 */
export function extractJson(text: string): Record<string, unknown> | null {
  if (!text) return null;
  for (let end = text.length - 1; end >= 0; end--) {
    if (text[end] !== "}") continue;
    let depth = 0;
    for (let start = end; start >= 0; start--) {
      const ch = text[start];
      if (ch === "}") depth++;
      else if (ch === "{") {
        depth--;
        if (depth === 0) {
          const candidate = text.slice(start, end + 1);
          try {
            const parsed = JSON.parse(candidate);
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              return parsed as Record<string, unknown>;
            }
          } catch {
            // Not valid JSON — keep scanning for an earlier object.
          }
          break;
        }
      }
    }
  }
  return null;
}

/** Builds the system + user prompts for the local LLM interpretation. */
export function buildInterpretPrompt(
  text: string,
  categories: CategoryContext[],
  todayISO: string,
): { system: string; user: string } {
  // Pre-compute the relative dates so a small local model never has to do
  // calendar arithmetic — it only has to copy the right ISO value.
  const base = new Date(`${todayISO}T00:00:00`);
  const shift = (days: number): string => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return isoFromLocalDate(d);
  };
  const yesterday = shift(-1);
  const dayBefore = shift(-2);
  const tomorrow = shift(1);
  const lastWeek = shift(-7);

  const categoryLines = categories.map((c) => {
    const recent = (c.recentMerchants ?? []).slice(0, 5).join(", ");
    return recent ? `- ${c.name} (achats recents : ${recent})` : `- ${c.name}`;
  });
  const catalogLines = CATEGORY_CATALOG.map((c) => `- ${c.name} : ${c.examples}`);

  const system = [
    "Tu convertis une phrase dictee en une depense.",
    "Reponds UNIQUEMENT avec un objet JSON valide, sans explication, sans markdown, au format exact :",
    '{"amount": <nombre en euros>, "merchant": <nom du commerce ou null>, "category": <un nom EXACT de la liste ou null>, "new_category": <proposition en 1 a 3 mots ou null>, "date": "<AAAA-MM-JJ>", "recurring": <true ou false>, "note": <detail utile ou null>}',
    `Nous sommes le ${todayISO}.`,
    `Dates : hier = ${yesterday}, avant-hier = ${dayBefore}, aujourd'hui = ${todayISO}, demain = ${tomorrow}, la semaine derniere = ${lastWeek}.`,
    `Categories du budget de l'utilisateur (choisis le nom EXACT) :\n${categoryLines.join("\n")}`,
    `Catalogue de reference avec exemples d'achats :\n${catalogLines.join("\n")}`,
    "Regles :",
    "- amount : nombre positif. 12,50 devient 12.5 ; '9 euros 99' devient 9.99 ; '9 euros 5' devient 9.05 ; douze euros devient 12.",
    "- date : la date de la depense. Si la phrase dit hier, date = " +
      yesterday +
      ". Si avant-hier, date = " +
      dayBefore +
      ". Pour 'il y a N jours' ou 'il y a N semaines', fais aujourd'hui moins N (jours) ou moins N fois 7 (semaines). 'lundi dernier' = le lundi le plus recent passe. Si aucune date n'est mentionnee, date = " +
      todayISO +
      ".",
    "- recurring : true si la depense est recurrente, mensuelle, un abonnement, ou se repete chaque mois.",
    "- merchant : le lieu ou la personne payee, uniquement s'il est present dans la phrase dictee, apres une preposition comme 'chez', 'a', 'a la', 'au' (ex : 'a la boulangerie' → 'Boulangerie', 'chez Lidl' → 'Lidl'). Les prepositions elles-memes ne font JAMAIS partie du nom. N'invente jamais un nom. Sinon null.",
    "- category : choisis le nom EXACT de la categorie existante la plus probable pour cet achat, en t'aidant du catalogue et des achats recents listes pour chaque categorie. Si aucune categorie existante ne correspond vraiment, category = null et propose new_category dans l'esprit du catalogue (meme nom que le catalogue si pertinent).",
    "- new_category : si aucune categorie existante ne convient, une categorie generique en 1 a 3 mots (ex : Alimentation, Restaurants, Sante, Loisirs).",
    "- La phrase dictee peut commencer par un verbe de commande (ajoute, note, enregistre, depense...). Ce sont des instructions pour l'application : ignore-les TOTALEMENT — jamais dans note, merchant ou category.",
    "- note : une courte description de l'achat (son objet), en 1 a 4 mots, avec une majuscule, en n'utilisant QUE des mots de la phrase dictee (jamais un verbe de commande). Ex : 'courses au marche' → 'Courses au marche', 'abonnement netflix' → 'Abonnement Netflix'. Ce n'est NI le lieu (merchant) NI la date (hier, il y a N jours) NI une instruction.",
  ].join("\n");
  const user = `Phrase dictee : "${text}"\nJSON :`;
  return { system, user };
}

/** ISO `yyyy-mm-dd` for a Date in its local timezone (no UTC shifting). */
export function isoFromLocalDate(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function todayISO(): string {
  return isoFromLocalDate(new Date());
}

const NUMBER_WORDS: Record<string, number> = {
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  quinze: 15,
  vingt: 20,
  trente: 30,
};

const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

const MONTHS: Record<string, number> = {
  janvier: 0,
  fevrier: 1,
  mars: 2,
  avril: 3,
  mai: 4,
  juin: 5,
  juillet: 6,
  aout: 7,
  septembre: 8,
  octobre: 9,
  novembre: 10,
  decembre: 11,
};

/**
 * Resolves French relative date expressions against today: hier / avant-hier,
 * "il y a N jours / N semaines" (digits or number words), "la semaine
 * derniere", "le mois dernier", "lundi dernier" (most recent past occurrence
 * of the weekday) and explicit "le 15 [novembre]". Returns null when nothing
 * recognizable is spoken — the LLM then decides.
 */
export function resolveRelativeDate(text: string, todayISOStr: string): string | null {
  const t = normalizeText(text);
  if (!t) return null;
  const today = new Date(`${todayISOStr}T00:00:00`);
  const shift = (days: number): string => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return isoFromLocalDate(d);
  };
  const shiftMonths = (months: number): string => {
    const d = new Date(today);
    d.setMonth(d.getMonth() + months);
    return isoFromLocalDate(d);
  };
  const daysFromWord = (raw: string): number | null => {
    const n = NUMBER_WORDS[raw] ?? Number(raw);
    return Number.isFinite(n) && n >= 1 && n <= 365 ? n : null;
  };

  if (/\bavant hier\b/.test(t)) return shift(-2);
  if (/\bhier\b/.test(t)) return shift(-1);
  if (/\bdemain\b/.test(t)) return shift(1);
  if (/\baujourd hui\b|\bce jour\b/.test(t)) return todayISOStr;

  // "il y a 3 jours", "il y a deux semaines"
  const ago = t.match(
    /\bil y a\s+(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|quinze|vingt|trente)\s+(jours?|semaines?)\b/,
  );
  if (ago) {
    const n = daysFromWord(ago[1]);
    if (n != null) return shift(ago[2].startsWith("semaine") ? -n * 7 : -n);
  }

  if (/\bsemaine derniere\b|\bsemaine passee\b/.test(t)) return shift(-7);
  if (/\bmois dernier\b|\bmois passe\b/.test(t)) return shiftMonths(-1);

  // "lundi dernier", "vendredi passe" → most recent past occurrence
  const weekday = t.match(
    new RegExp(`\\b(${WEEKDAYS.join("|")})\\b\\s+(dernier|derniere|passe|passee)`),
  );
  if (weekday) {
    const target = WEEKDAYS.indexOf(weekday[1]);
    let diff = today.getDay() - target;
    if (diff <= 0) diff += 7;
    return shift(-diff);
  }

  // "le 15 novembre", "le 3" — never when the number is a price
  // ("le 3 euros" is not a date).
  const day = t.match(
    /\ble\s+(\d{1,2})(?:\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre))?\b(?!\s*(?:euros?|eur\b|€))/,
  );
  if (day) {
    const d = Number(day[1]);
    if (d >= 1 && d <= 31) {
      const month = day[2] ? MONTHS[day[2]] : today.getMonth();
      const date = new Date(today.getFullYear(), month, d);
      // A future date refers to its previous occurrence.
      if (date > today) {
        if (day[2]) date.setFullYear(date.getFullYear() - 1);
        else date.setMonth(date.getMonth() - 1);
      }
      return isoFromLocalDate(date);
    }
  }
  return null;
}

/** Regex-escapes a string for literal inclusion in a RegExp. */
function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Words that describe when the expense happened — never note material. */
const DATE_WORDS =
  /\b(hier|avant[- ]hier|aujourd'?hui|demain|ce\s+matin|ce\s+soir|matin|midi|soir|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|semaine|derniere?|passe[e]?|il\s+y\s+a|jours?|semaines?)\b/gi;

/**
 * Well-known places → generic budget category. Keys are accent-free
 * (normalized) so `matchCategoryName` can compare them with spoken text and
 * with the user's existing category names ("Sante" matches "Santé").
 */
const PLACE_CATEGORY_HINTS: Record<string, string> = {
  boulangerie: "Alimentation",
  boulanger: "Alimentation",
  patisserie: "Alimentation",
  supermarche: "Alimentation",
  superette: "Alimentation",
  epicerie: "Alimentation",
  monoprix: "Alimentation",
  carrefour: "Alimentation",
  lidl: "Alimentation",
  aldi: "Alimentation",
  leclerc: "Alimentation",
  intermarche: "Alimentation",
  restaurant: "Restaurants",
  resto: "Restaurants",
  pizzeria: "Restaurants",
  kebab: "Restaurants",
  brasserie: "Restaurants",
  cafe: "Restaurants",
  bar: "Restaurants",
  mcdo: "Restaurants",
  mcdonald: "Restaurants",
  pharmacie: "Sante",
  essence: "Transport",
  carburant: "Transport",
  station: "Transport",
  parking: "Transport",
  peage: "Transport",
  bus: "Transport",
  metro: "Transport",
  tram: "Transport",
  train: "Transport",
  sncf: "Transport",
  uber: "Transport",
  taxi: "Transport",
  cinema: "Loisirs",
  theatre: "Loisirs",
  piscine: "Loisirs",
  coiffeur: "Beaute",
  garage: "Transport",
  mecanicien: "Transport",
};

/** Hint keywords that are purchases rather than shops — never a merchant. */
const PRODUCT_HINT_KEYS = new Set(["essence", "carburant"]);

/** Grammatical filler words dropped when building the note. */
const FILLER_WORDS = new Set([
  "d",
  "de",
  "du",
  "des",
  "a",
  "à",
  "au",
  "aux",
  "la",
  "le",
  "les",
  "l",
  "pour",
  "chez",
  "sur",
  "dans",
  "et",
  "avec",
  "mon",
  "ma",
  "mes",
  "euros",
  "eur",
  "€",
  "j",
  "ai",
  "est",
  "etait",
  "il",
  "y",
  "on",
  "nous",
  "paye",
  "payee",
  "payes",
  "payer",
  "faire",
  "fait",
  "acheter",
  "achete",
  "acheté",
  "aller",
  "alle",
  // Command verbs — instructions to the app, never note material.
  "ajoute",
  "ajouter",
  "ajouté",
  "note",
  "noter",
  "noté",
  "enregistre",
  "enregistrer",
  "dépense",
  "dépensé",
  "dépenses",
  "depense",
  "depense",
]);

const PLACE_HINT_KEYS = Object.keys(PLACE_CATEGORY_HINTS).sort((a, b) => b.length - a.length);

/** Finds the first well-known place keyword in a sentence. */
export function findPlaceHint(text: string): { key: string; label: string } | null {
  const t = normalizeText(text);
  if (!t) return null;
  for (const key of PLACE_HINT_KEYS) {
    if (new RegExp(`\\b${key}\\b`).test(t)) return { key, label: PLACE_CATEGORY_HINTS[key] };
  }
  return null;
}

/**
 * Imperative command verbs ("ajoute 30 euros…", "note mes courses…") are
 * instructions to the app, never purchase content: they are stripped before
 * merchant/note/category matching so they can't become note material or
 * fuzzily match a category ("ajoute" ≈ "Abonnements").
 */
const COMMAND_VERBS =
  /^(?:\s*(?:ajout(?:e|er|ez|ée?|és?es?)|not(?:e|er|ez|ée?|és?es?)|enregistr(?:e|er|ez|ée?|és?es?)|cr(?:é|e)(?:e|er|ez)|d[ée]pens(?:e|er|ez|ée?|és?es?)|pay(?:e|er|ez|ée?|és?es?)|dits?|dis)\b[\s,;:]*)+/i;

export function stripCommands(text: string): string {
  return text.replace(COMMAND_VERBS, "").trim();
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * Category resolution from sentence context: prefers an existing category
 * matching the place keyword itself, then one matching the generic label,
 * else proposes the generic label as a new category.
 */
export function inferCategoryFromText(
  text: string,
  categoryNames: string[],
): { categoryName: string | null; newCategoryName: string | null } {
  const hint = findPlaceHint(text);
  if (!hint) return { categoryName: null, newCategoryName: null };
  const direct = matchCategoryName(hint.key, categoryNames);
  if (direct) return { categoryName: direct, newCategoryName: null };
  const generic = matchCategoryName(hint.label, categoryNames);
  if (generic) return { categoryName: generic, newCategoryName: null };
  return { categoryName: null, newCategoryName: hint.label };
}

/** Relative date phrases (never note material). */
const DATE_PHRASES =
  /\bil y a\s+(?:\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|quinze|vingt|trente)\s+(?:jours?|semaines?)\b/gi;

/** Words that describe the act of logging, not the purchase — never note material. */
const LOG_WORDS =
  /\b(?:ajout(?:e|er|ez|ée?|és?es?)|not(?:e|er|ez|ée?|és?es?)|enregistr(?:e|er|ez|ée?|és?es?)|d[ée]pens(?:e|er|ez|ée?|és?es?))\b/gi;

/** Strips date words and the merchant from a note; drops it if nothing remains. */
export function cleanNote(note: string | null, merchant: string | null): string | null {
  if (!note) return null;
  let s = stripCommands(note);
  if (merchant) s = s.replace(new RegExp(escapeRegExp(merchant), "gi"), " ");
  s = s
    .replace(DATE_PHRASES, " ")
    .replace(DATE_WORDS, " ")
    .replace(LOG_WORDS, " ")
    .replace(/\b\d+(?:[.,]\d+)?\b/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  s = s
    .replace(/^[\s,;:.–-]+/, "")
    .replace(/[\s,;:.–-]+$/, "")
    .trim();
  return s.length >= 3 ? s : null;
}

/**
 * Fallback parser without any AI model: regexes + keyword heuristics.
 * Used when the LLM is unavailable or returns garbage, and as the only
 * interpreter on web.
 */
export function parseWithRules(
  text: string,
  categoryNames: string[],
  todayISO: string,
): VoiceExpenseDraft {
  const draft: VoiceExpenseDraft = {
    amount: null,
    merchant: null,
    categoryName: null,
    newCategoryName: null,
    date: null,
    recurring: false,
    note: null,
  };
  const raw = text.trim();
  if (!raw) return draft;
  // Command verbs ("ajoute", "note"…) are instructions, never purchase
  // content — everything below matches against the stripped sentence.
  const stripped = stripCommands(raw) || raw;

  // Amount: "12,50 €", "12.5 euros", "12 eur" — otherwise the first number.
  // Spoken cents: "9 euros 99" → 9.99, "9 euros 5" → 9.05.
  const withCurrency = raw.match(
    /(\d+(?:[.,]\d+)?)\s*(?:€|euros?|eur\b)\s*(?:et\s+)?(\d{1,2})?\b/i,
  );
  const amountMatch = withCurrency ?? raw.match(/(\d+(?:[.,]\d+)?)/);
  if (amountMatch) {
    let value = Number(amountMatch[1].replace(",", "."));
    if (amountMatch[2] != null && Number.isFinite(value)) {
      value += Number(amountMatch[2]) / 100;
    }
    if (Number.isFinite(value) && value > 0) draft.amount = value;
  }

  draft.date = resolveRelativeDate(raw, todayISO);
  draft.recurring =
    /recurren|mensuel|mensuelle|chaque mois|tous les mois|abonnement|regulier/i.test(raw);

  // Category: an existing category name in the sentence (fuzzy-matched, since
  // transcription glitches are common) is the strongest signal; place
  // keywords only fill the gap.
  const matched = matchCategoryName(stripped, categoryNames);
  if (matched) {
    draft.categoryName = matched;
  } else {
    const hint = inferCategoryFromText(stripped, categoryNames);
    draft.categoryName = hint.categoryName;
    draft.newCategoryName = hint.newCategoryName;
  }

  // Merchant: "chez X" / "à la X" / "au X" (also accentless "a X" — dictation
  // and transcription rarely add accents or capitals). Trailing date words
  // that belong to the sentence ("chez Lidl hier") are stripped.
  const stopWords = new Set([
    "hier",
    "demain",
    "aujourd",
    "hui",
    "semaine",
    "mois",
    "dernier",
    "derniere",
    "matin",
    "soir",
  ]);
  const cleanMerchant = (name: string): string => {
    const words = name.split(/\s+/);
    while (words.length > 1 && stopWords.has(words[words.length - 1].toLowerCase())) words.pop();
    return words
      .filter((w) => !stopWords.has(w.toLowerCase()))
      .join(" ")
      .trim();
  };
  const merchant = stripped.match(
    /\b(?:chez|au|aux|à|a)\s+(?:la\s+|le\s+|les\s+|l\s*')?([\p{L}'&.-]+(?:\s+[\p{L}'&.-]+)?)/iu,
  );
  if (merchant) {
    const cleaned = cleanMerchant(merchant[1]);
    // A purchase keyword ("essence", "carburant") is never a merchant.
    if (
      cleaned &&
      !PRODUCT_HINT_KEYS.has(normalizeText(cleaned)) &&
      normalizeText(cleaned) !== "euros"
    ) {
      draft.merchant = cleaned
        .split(/\s+/)
        .map((w) => capitalize(w))
        .join(" ");
    }
  }

  // A well-known place keyword ("à la boulangerie") is a merchant even when
  // spoken without a capital letter. Purchases ("essence") are not merchants.
  if (!draft.merchant) {
    const place = findPlaceHint(raw);
    if (place && !PRODUCT_HINT_KEYS.has(place.key)) draft.merchant = capitalize(place.key);
  }

  // Note: a short interpretation of the purchase — the meaningful words left
  // once the amount, the date words and the merchant are removed.
  let residual = stripped;
  if (amountMatch && stripped.includes(amountMatch[0])) {
    residual = residual.replace(amountMatch[0], " ");
  }
  if (draft.merchant) {
    residual = residual.replace(new RegExp(escapeRegExp(draft.merchant), "gi"), " ");
  }
  residual = residual
    .replace(DATE_PHRASES, " ")
    .replace(DATE_WORDS, " ")
    .replace(/\b\d+(?:[.,]\d+)?\b/g, " ");
  const kept = residual
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/^([djlnt])'/i, "")) // "d'essence" → "essence"
    .filter((w) => {
      const lw = w.toLowerCase();
      return lw.length >= 2 && !FILLER_WORDS.has(lw) && !/^\d+([.,]\d+)?$/.test(lw);
    });
  const note = kept.length ? capitalize(kept.join(" ")) : null;
  draft.note =
    note && (!draft.merchant || normalizeText(note) !== normalizeText(draft.merchant))
      ? note
      : null;

  return draft;
}

/** True when a value is actually said in the transcript (fuzzy word match). */
function appearsInText(value: string, rawText: string): boolean {
  const v = normalizeText(value);
  if (!v) return false;
  const t = normalizeText(rawText);
  if (t.includes(v)) return true;
  const words = new Set(t.split(" "));
  return v
    .split(" ")
    .every(
      (w) =>
        w.length < 4 ||
        words.has(w) ||
        [...words].some((tw) => tw.length >= 5 && tw[0] === w[0] && similarity(w, tw) >= 0.8),
    );
}

/** True when at least one significant word of the note is in the transcript. */
function noteGrounded(note: string, rawText: string): boolean {
  const words = normalizeText(note)
    .split(" ")
    .filter((w) => w.length >= 4);
  if (words.length === 0) return false;
  const t = normalizeText(rawText);
  return words.some((w) => t.includes(w));
}

/**
 * Applies an LLM JSON payload to a draft. The model decides, but every field
 * is validated against the transcript (the source of truth): a small local
 * model sometimes echoes prompt examples ("Essence" for a garage visit) that
 * the user never said — ungrounded values are replaced by values derived from
 * the transcript itself.
 */
export function draftFromJson(
  json: Record<string, unknown>,
  categoryNames: string[],
  rawText: string,
  todayISOStr: string,
): VoiceExpenseDraft {
  const num = (v: unknown): number | null => {
    if (typeof v === "number" && Number.isFinite(v) && v > 0) return v;
    if (typeof v === "string") {
      const n = Number(v.replace(",", "."));
      return Number.isFinite(n) && n > 0 ? n : null;
    }
    return null;
  };
  const str = (v: unknown): string | null => {
    if (typeof v !== "string") return null;
    const s = v.trim();
    return s && s.toLowerCase() !== "null" && s.toLowerCase() !== "none" ? s : null;
  };

  // Ground truth extracted from the transcript itself (amount pattern, dates,
  // merchant via "chez/à la"/place keywords, residual note).
  const grounded = parseWithRules(rawText, categoryNames, todayISOStr);
  const modelAmount = num(json.amount);
  const modelDate = str(json.date);
  const modelMerchant = str(json.merchant);

  // Amount: the transcript's own digits win; the model only fills the gap
  // (spoken number words like "douze euros" leave no digit pattern).
  const amount = grounded.amount ?? modelAmount;

  // Date: spoken relative dates are authoritative, then the model's.
  const date =
    grounded.date ?? (modelDate && /^\d{4}-\d{2}-\d{2}$/.test(modelDate) ? modelDate : null);

  // Merchant: the model's is kept only when it is actually in the transcript.
  const merchant =
    modelMerchant && appearsInText(modelMerchant, rawText) ? modelMerchant : grounded.merchant;

  // Category: the model decides, validated against the existing names.
  const category = str(json.category);
  let categoryName = matchCategoryName(category, categoryNames);
  let newCategoryName = categoryName ? null : str(json.new_category);
  if (newCategoryName) {
    // A "new" category that (fuzzily) matches an existing one is just a
    // transcription glitch — reuse the existing category instead of creating
    // a near-duplicate.
    const snapped = matchCategoryName(newCategoryName, categoryNames);
    if (snapped) {
      categoryName = snapped;
      newCategoryName = null;
    } else {
      // A "new" category must be a reference catalog name or grounded in the
      // transcript — otherwise it is a hallucination ("Essence" for a garage).
      const inCatalog = matchCategoryName(
        newCategoryName,
        CATEGORY_CATALOG.map((c) => c.name),
      );
      if (!inCatalog && !appearsInText(newCategoryName, rawText)) newCategoryName = null;
    }
  }
  if (!categoryName && !newCategoryName) {
    categoryName = grounded.categoryName;
    newCategoryName = grounded.newCategoryName;
  }

  // Note: the model's interpretation only when its words come from the
  // transcript; otherwise the residual-derived description.
  let note = cleanNote(str(json.note), merchant);
  if (note && !noteGrounded(note, rawText)) note = null;
  if (!note) note = grounded.note;

  return {
    amount,
    merchant,
    categoryName,
    newCategoryName,
    date,
    recurring: grounded.recurring || json.recurring === true || json.recurring === "true",
    note,
  };
}
