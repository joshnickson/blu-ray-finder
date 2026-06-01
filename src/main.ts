import "./style.css";

const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY as string;

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";
const TMDB_IMAGE_BASE_SMALL = "https://image.tmdb.org/t/p/w92";

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface TmdbSearchResult {
  id: number;
  title: string;
  release_date: string;
  poster_path: string | null;
  overview: string;
}

interface TmdbSearchResponse {
  results: TmdbSearchResult[];
  total_results: number;
  page: number;
}

interface TmdbGenre {
  id: number;
  name: string;
}

interface TmdbMovieDetails {
  id: number;
  title: string;
  release_date: string;
  runtime: number | null;
  poster_path: string | null;
  overview: string;
  genres: TmdbGenre[];
  imdb_id: string | null;
  vote_average: number;
}

interface TmdbCrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
}

interface TmdbCastMember {
  id: number;
  name: string;
  character: string;
}

interface TmdbCredits {
  id: number;
  crew: TmdbCrewMember[];
  cast: TmdbCastMember[];
}

interface StoreDeal {
  title: string;
  format: string;
  price: string;
  url: string;
}

// ─── DOM refs ─────────────────────────────────────────────────────────────────

const searchForm = document.getElementById("search-form") as HTMLFormElement;
const searchInput = document.getElementById("search-input") as HTMLInputElement;
const searchSuggestions = document.getElementById(
  "search-suggestions"
) as HTMLUListElement;
const loadingSpinner = document.getElementById(
  "loading-spinner"
) as HTMLDivElement;
const movieInfoContainer = document.getElementById(
  "movie-info"
) as HTMLDivElement;
const storeLinksContainer = document.getElementById(
  "store-links"
) as HTMLDivElement;

const finderPage = document.getElementById("finder-page") as HTMLDivElement;
const wishlistPage = document.getElementById("wishlist-page") as HTMLDivElement;
const wishlistList = document.getElementById("wishlist-list") as HTMLDivElement;
const wishlistEmpty = document.getElementById(
  "wishlist-empty"
) as HTMLDivElement;
const navFinderBtn = document.getElementById("nav-finder") as HTMLButtonElement;
const navWishlistBtn = document.getElementById(
  "nav-wishlist"
) as HTMLButtonElement;
const wishlistCount = document.getElementById(
  "wishlist-count"
) as HTMLSpanElement;

const settingsBtn = document.getElementById(
  "settings-btn"
) as HTMLButtonElement;
const settingsModal = document.getElementById(
  "settings-modal"
) as HTMLDivElement;
const settingsClose = document.getElementById(
  "settings-close"
) as HTMLButtonElement;
const themeLightBtn = document.getElementById(
  "theme-light"
) as HTMLButtonElement;
const themeDarkBtn = document.getElementById("theme-dark") as HTMLButtonElement;
const fontPrimaryEl = document.getElementById(
  "font-primary"
) as HTMLSelectElement;
const fontSecondaryEl = document.getElementById(
  "font-secondary"
) as HTMLSelectElement;
const fontPrimaryPreview = document.getElementById(
  "font-primary-preview"
) as HTMLParagraphElement;
const fontSecondaryPreview = document.getElementById(
  "font-secondary-preview"
) as HTMLParagraphElement;

// ─── Font stacks ──────────────────────────────────────────────────────────────

const FONT_STACKS: Record<string, string> = {
  GrillagesExtrabold: "'GrillagesExtrabold', 'Arial Black', Arial, sans-serif",
  GrillagesBold: "'GrillagesBold', 'Arial Black', Arial, sans-serif",
  GrillagesThin: "'GrillagesThin', Arial, sans-serif",
  Lato: "'Lato', 'Arial Black', Arial, sans-serif",
  Montserrat: "'Montserrat', 'Arial Black', Arial, sans-serif",
  Roboto: "'Roboto', Arial, sans-serif",
  Futura: "'Futura', 'Century Gothic', 'Trebuchet MS', sans-serif",
  "Times New Roman": "'Times New Roman', Times, serif",
  Garamond: "'EB Garamond', Garamond, Georgia, serif",
  Georgia: "Georgia, serif",
};

// ─── Store formats ────────────────────────────────────────────────────────────

interface StoreFormat {
  format: string;
  checkboxId: string;
  hmvFormat: string;
  keywords: string;
}

const STORE_FORMATS: StoreFormat[] = [
  {
    format: "4K UHD",
    checkboxId: "fmt-4k",
    hmvFormat: "4K+Ultra+HD+Blu-ray",
    keywords: "4K UHD Blu-ray",
  },
  {
    format: "Steelbook",
    checkboxId: "fmt-steelbook",
    hmvFormat: "Steelbook",
    keywords: "Steelbook Blu-ray",
  },
  {
    format: "Blu-ray",
    checkboxId: "fmt-bluray",
    hmvFormat: "Blu-ray",
    keywords: "Blu-ray",
  },
  {
    format: "DVD",
    checkboxId: "fmt-dvd",
    hmvFormat: "DVD",
    keywords: "DVD",
  },
];

// ─── Settings persistence ─────────────────────────────────────────────────────

type Settings = {
  dark: boolean;
  fontPrimary: string;
  fontSecondary: string;
  formats: string[];
};

const ALL_FORMATS = STORE_FORMATS.map((f) => f.format);

function loadSettings(): Settings {
  const defaults: Settings = {
    dark: window.matchMedia("(prefers-color-scheme: dark)").matches,
    fontPrimary: "GrillagesBold",
    fontSecondary: "GrillagesThin",
    formats: ALL_FORMATS,
  };
  try {
    const raw = localStorage.getItem("bf-settings");
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      return { ...defaults, ...parsed };
    }
  } catch {
    /* ignore */
  }
  return defaults;
}

function saveSettings(s: Settings): void {
  localStorage.setItem("bf-settings", JSON.stringify(s));
}

// ─── Apply settings ───────────────────────────────────────────────────────────

function applyTheme(dark: boolean): void {
  document.documentElement.classList.toggle("dark", dark);
  themeLightBtn.classList.toggle("brut-toggle--active", !dark);
  themeDarkBtn.classList.toggle("brut-toggle--active", dark);
}

function applyFont(role: "primary" | "secondary", name: string): void {
  const stack = FONT_STACKS[name] ?? FONT_STACKS["Lato"];
  const varName = role === "primary" ? "--font-primary" : "--font-secondary";
  document.documentElement.style.setProperty(varName, stack);

  const preview =
    role === "primary" ? fontPrimaryPreview : fontSecondaryPreview;
  preview.style.fontFamily = stack;
}

function applyAllSettings(s: Settings): void {
  applyTheme(s.dark);
  applyFont("primary", s.fontPrimary);
  applyFont("secondary", s.fontSecondary);
  fontPrimaryEl.value = s.fontPrimary;
  fontSecondaryEl.value = s.fontSecondary;
  for (const { format, checkboxId } of STORE_FORMATS) {
    const el = document.getElementById(checkboxId);
    if (el instanceof HTMLInputElement) el.checked = s.formats.includes(format);
  }
}

// ─── Settings modal ───────────────────────────────────────────────────────────

function openSettings(): void {
  settingsModal.classList.remove("hidden");
}
function closeSettings(): void {
  settingsModal.classList.add("hidden");
}

settingsBtn.addEventListener("click", openSettings);
settingsClose.addEventListener("click", closeSettings);
settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) closeSettings();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeSettings();
});

themeLightBtn.addEventListener("click", () => {
  const s = loadSettings();
  s.dark = false;
  saveSettings(s);
  applyTheme(false);
});

themeDarkBtn.addEventListener("click", () => {
  const s = loadSettings();
  s.dark = true;
  saveSettings(s);
  applyTheme(true);
});

fontPrimaryEl.addEventListener("change", () => {
  const s = loadSettings();
  s.fontPrimary = fontPrimaryEl.value;
  saveSettings(s);
  applyFont("primary", fontPrimaryEl.value);
});

fontSecondaryEl.addEventListener("change", () => {
  const s = loadSettings();
  s.fontSecondary = fontSecondaryEl.value;
  saveSettings(s);
  applyFont("secondary", fontSecondaryEl.value);
});

// ─── Boot ─────────────────────────────────────────────────────────────────────

applyAllSettings(loadSettings());

// Reveal the page now that styles (this module's CSS import) and theme are
// applied. The inline <head> guard keeps it hidden until this runs.
document.documentElement.classList.add("theme-ready");

// ─── Utilities ────────────────────────────────────────────────────────────────

function setLoading(active: boolean): void {
  loadingSpinner.classList.toggle("hidden", !active);
}

function clearContainers(): void {
  movieInfoContainer.innerHTML = "";
  storeLinksContainer.innerHTML = "";
  movieInfoContainer.classList.add("hidden");
  storeLinksContainer.classList.add("hidden");
}

function formatRuntime(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return "N/A";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ─── TMDb API ─────────────────────────────────────────────────────────────────

async function searchMovies(query: string): Promise<TmdbSearchResult[]> {
  const url =
    `${TMDB_BASE}/search/movie` +
    `?query=${encodeURIComponent(query)}` +
    `&api_key=${TMDB_API_KEY}` +
    `&language=en-US&page=1&include_adult=false`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDb search failed (${res.status})`);

  const data = (await res.json()) as TmdbSearchResponse;
  return data.results;
}

async function fetchMovieDetails(movieId: number): Promise<TmdbMovieDetails> {
  const url = `${TMDB_BASE}/movie/${movieId}?api_key=${TMDB_API_KEY}&language=en-US`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDb details failed (${res.status})`);
  return (await res.json()) as TmdbMovieDetails;
}

async function fetchMovieCredits(movieId: number): Promise<TmdbCredits> {
  const url = `${TMDB_BASE}/movie/${movieId}/credits?api_key=${TMDB_API_KEY}&language=en-US`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDb credits failed (${res.status})`);
  return (await res.json()) as TmdbCredits;
}

function findDirector(credits: TmdbCredits): string {
  return credits.crew.find((m) => m.job === "Director")?.name ?? "Unknown";
}

// ─── Store Search Links ───────────────────────────────────────────────────────

// None of these retailers can be scraped from the browser: HMV serves a
// Cloudflare 403 to every CORS proxy, Amazon blocks cross-origin reads while
// reserving live prices for its server-signed Product Advertising API, and the
// Shopify (Rarewaves, Arrow Films) and THG (Zavvi) storefronts likewise block
// cross-origin reads and expose no CORS-friendly price API. So for every store
// we generate format-specific deep-links — one click lands the user on a
// pre-filtered results page where the live prices are shown.

function selectedFormats(): StoreFormat[] {
  return STORE_FORMATS.filter(({ checkboxId }) => {
    const el = document.getElementById(checkboxId);
    return el instanceof HTMLInputElement && el.checked;
  });
}

function buildHmvSearchLinks(
  movieTitle: string,
  formats: StoreFormat[]
): StoreDeal[] {
  return formats.map(({ format, hmvFormat }) => ({
    title: movieTitle,
    format,
    price: "Search HMV",
    url:
      `https://hmv.com/search?searchtext=${encodeURIComponent(movieTitle)}` +
      `&searchcategory=&categories=format&format=${encodeURIComponent(
        hmvFormat
      )}`,
  }));
}

// Builds one format-specific deal per given format, appending each format's
// keywords to the title and routing the combined query through `urlFor`. Shared
// by every plain-text store search (Amazon, Rarewaves, Zavvi, Arrow Films).
function buildKeywordSearchLinks(
  movieTitle: string,
  formats: StoreFormat[],
  label: string,
  urlFor: (query: string) => string
): StoreDeal[] {
  return formats.map(({ format, keywords }) => ({
    title: movieTitle,
    format,
    price: label,
    url: urlFor(`${movieTitle} ${keywords}`),
  }));
}

function buildAmazonSearchLinks(
  movieTitle: string,
  formats: StoreFormat[]
): StoreDeal[] {
  return buildKeywordSearchLinks(
    movieTitle,
    formats,
    "Search Amazon",
    (q) => `https://www.amazon.co.uk/s?k=${encodeURIComponent(q)}&i=dvd`
  );
}

function buildRarewavesSearchLinks(
  movieTitle: string,
  formats: StoreFormat[]
): StoreDeal[] {
  return buildKeywordSearchLinks(
    movieTitle,
    formats,
    "Search Rarewaves",
    (q) =>
      `https://www.rarewaves.com/search?q=${encodeURIComponent(q)}&page=1&view=36&grid_list=grid-view&sort_by=manual&filter=type_Blu-ray`
  );
}

function buildZavviSearchLinks(
  movieTitle: string,
  formats: StoreFormat[]
): StoreDeal[] {
  return buildKeywordSearchLinks(
    movieTitle,
    formats,
    "Search Zavvi",
    (q) =>
      `https://www.zavvi.com/search/?q=${encodeURIComponent(q)}&facetFilters=categoryLevel2%3ADVD+and+Blu-Ray%7CcategoryLevel3%3ABlu-ray`
  );
}

function buildArrowSearchLinks(
  movieTitle: string,
  formats: StoreFormat[]
): StoreDeal[] {
  return buildKeywordSearchLinks(
    movieTitle,
    formats,
    "Search Arrow",
    (q) => `https://www.arrowfilms.com/search?q=${encodeURIComponent(q)}`
  );
}

// ─── Rendering ────────────────────────────────────────────────────────────────

// Per-format accent class. Sets the --fmt colour var consumed by both the
// open-all ghost chips and the subtle format-lookup links.
const FORMAT_FMT_CLASS: Record<string, string> = {
  "4K UHD": "fmt-4k",
  "Blu-ray": "fmt-bluray",
  DVD: "fmt-dvd",
  Steelbook: "fmt-steelbook",
  Physical: "fmt-physical",
};

function renderMovieInfo(details: TmdbMovieDetails, director: string): void {
  const safeTitle = escapeHtml(details.title);
  const year = details.release_date?.split("-")[0] ?? "N/A";

  currentMovie = {
    id: details.id,
    title: details.title,
    year,
    poster_path: details.poster_path,
  };
  const safeOverview = escapeHtml(details.overview);
  const safeDirector = escapeHtml(director);

  const posterUrl = details.poster_path
    ? `${TMDB_IMAGE_BASE}${details.poster_path}`
    : null;

  const posterHtml = posterUrl
    ? `<img
         id="movie-poster"
         src="${posterUrl}"
         alt="${safeTitle} poster"
         crossorigin="anonymous"
         class="w-full sm:w-40 h-auto object-cover flex-shrink-0"
         style="border: 3px solid var(--bd);"
       />`
    : `<div class="w-full sm:w-40 h-60 flex items-center justify-center flex-shrink-0"
           style="border: 3px solid var(--bd); background: var(--bg);">
         <span class="brut-label">No poster</span>
       </div>`;

  const imdbHtml = details.imdb_id
    ? `<a
         href="https://www.imdb.com/title/${details.imdb_id}/"
         target="_blank"
         rel="noopener noreferrer"
         class="text-xs font-black tracking-wide underline"
         style="color: #ff9900;"
       >IMDb ↗</a>`
    : `<span class="brut-label">N/A</span>`;

  const genresHtml = details.genres
    .map((g) => `<span class="brut-tag">${escapeHtml(g.name)}</span>`)
    .join("");

  const ratingPct = Math.round(details.vote_average * 10);

  movieInfoContainer.innerHTML = `
    <div class="flex flex-col sm:flex-row gap-6 p-6">
      ${posterHtml}
      <div class="flex flex-col gap-4 min-w-0">
        <div style="border-bottom: 3px solid var(--bd); padding-bottom: 0.75rem;">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-2xl font-black tracking-wide leading-tight" style="color: var(--fg);">${safeTitle}</h2>
              <p class="brut-label mt-1">${year}</p>
            </div>
            <button id="wishlist-toggle" type="button" class="brut-toggle shrink-0">
              ♡ Add to wishlist
            </button>
          </div>
        </div>
        ${
          genresHtml
            ? `<div class="flex flex-wrap gap-1.5">${genresHtml}</div>`
            : ""
        }
        <p class="brut-prose text-sm leading-relaxed line-clamp-4"
           style="color: var(--fg); opacity: 0.8; font-weight: normal;"
        >${safeOverview}</p>
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span class="brut-label block mb-1">Director</span>
            <span class="font-black text-sm" style="color: var(--fg);">${safeDirector}</span>
          </div>
          <div>
            <span class="brut-label block mb-1">Runtime</span>
            <span class="font-black text-sm" style="color: var(--fg); font-family: 'Courier New', monospace;">${formatRuntime(
              details.runtime
            )}</span>
          </div>
          <div>
            <span class="brut-label block mb-1">Rating</span>
            <div class="flex items-center gap-2">
              <div class="flex-1 brut-rating-track max-w-24">
                <div class="brut-rating-fill" style="width:${ratingPct}%"></div>
              </div>
              <span class="font-black text-xs" style="color: var(--fg); font-family: 'Courier New', monospace;">${details.vote_average.toFixed(
                1
              )}</span>
            </div>
          </div>
          <div>
            <span class="brut-label block mb-1">IMDb</span>
            ${imdbHtml}
          </div>
        </div>
      </div>
    </div>
  `;

  movieInfoContainer.classList.remove("hidden");
  updateWishlistToggleButton();

  // Kick off ambient palette extraction. Use a dedicated CORS-tagged image
  // so we get a CORS-clean response even if the visible <img> was cached
  // without CORS headers from an earlier non-CORS load.
  if (posterUrl) loadAndApplyPalette(posterUrl);
}

// ─── Ambient poster-color background ──────────────────────────────────────────

type RGB = [number, number, number];

// Load a CORS-tagged copy of the poster and apply its palette. If the browser
// has the URL cached from a prior non-CORS request, the crossOrigin load fails
// with onerror — retry once with a cache-busting query so the second request
// is a fresh CORS fetch.
function loadAndApplyPalette(url: string): void {
  const attempt = (src: string, retry: boolean): void => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = (): void => {
      try {
        const palette = extractPalette(img);
        if (palette.length > 0) applyAmbientPalette(palette);
      } catch {
        /* tainted canvas — give up, keep default ambient */
      }
    };
    img.onerror = (): void => {
      if (retry) attempt(`${url}${url.includes("?") ? "&" : "?"}_=${Date.now()}`, false);
    };
    img.src = src;
  };
  attempt(url, true);
}

// Sample the poster into a small canvas and pick three dominant, vibrant
// colors. Quantizes pixels into coarse RGB buckets, discards near-black,
// near-white and very desaturated pixels, then takes the top buckets with
// a minimum perceptual distance so the three slots stay visually distinct.
function extractPalette(img: HTMLImageElement): RGB[] {
  const W = 60;
  const H = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * W));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);

  const buckets = new Map<number, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 200) continue;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    // Skip near-black, near-white, and washed-out grey pixels.
    if (max < 25 || min > 235) continue;
    if (max - min < 18 && max > 60 && max < 200) continue;

    // 5-bit-per-channel quantization for grouping similar shades.
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const slot = buckets.get(key);
    if (slot) {
      slot.r += r;
      slot.g += g;
      slot.b += b;
      slot.n += 1;
    } else {
      buckets.set(key, { r, g, b, n: 1 });
    }
  }

  const sorted = Array.from(buckets.values())
    .map((s) => ({
      rgb: [
        Math.round(s.r / s.n),
        Math.round(s.g / s.n),
        Math.round(s.b / s.n),
      ] as RGB,
      n: s.n,
    }))
    .sort((a, b) => b.n - a.n);

  const picked: RGB[] = [];
  const MIN_DIST = 60;
  for (const { rgb } of sorted) {
    if (picked.every((p) => colorDistance(p, rgb) > MIN_DIST)) {
      picked.push(rgb);
      if (picked.length === 3) break;
    }
  }
  return picked;
}

function colorDistance(a: RGB, b: RGB): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function applyAmbientPalette(palette: RGB[]): void {
  const root = document.documentElement;
  const [c1, c2, c3] = [palette[0], palette[1] ?? palette[0], palette[2] ?? palette[1] ?? palette[0]];
  root.style.setProperty("--ambient-1", `${c1[0]}, ${c1[1]}, ${c1[2]}`);
  root.style.setProperty("--ambient-2", `${c2[0]}, ${c2[1]}, ${c2[2]}`);
  root.style.setProperty("--ambient-3", `${c3[0]}, ${c3[1]}, ${c3[2]}`);
}

// Every store builds a list of format-specific search links for a title,
// restricted to the formats passed in.
const STORE_SEARCHES: {
  name: string;
  build: (title: string, formats: StoreFormat[]) => StoreDeal[];
}[] = [
  { name: "HMV", build: buildHmvSearchLinks },
  { name: "Amazon", build: buildAmazonSearchLinks },
  { name: "Rarewaves", build: buildRarewavesSearchLinks },
  { name: "Zavvi", build: buildZavviSearchLinks },
  { name: "Arrow Films", build: buildArrowSearchLinks },
];

// The movie whose links are currently shown, so format toggles and "open all"
// actions can rebuild/replay the links without another TMDb round-trip.
let currentMovieTitle: string | null = null;

// Open a search tab at every store for a single format of a given title.
function openAllForFormat(title: string, format: string): void {
  const sf = STORE_FORMATS.find((f) => f.format === format);
  if (!sf) return;
  for (const { build } of STORE_SEARCHES) {
    const deal = build(title, [sf])[0];
    if (deal) window.open(deal.url, "_blank", "noopener");
  }
}

// One ghost "Open all <format>" chip per given format. Each chip carries its
// own title so a single delegated handler can serve both pages.
function buildOpenAllChipsHtml(
  movieTitle: string,
  formats: StoreFormat[]
): string {
  return formats
    .map(({ format }) => {
      const fmtClass = FORMAT_FMT_CLASS[format] ?? FORMAT_FMT_CLASS["Physical"];
      return `
        <button
          type="button"
          class="open-all-btn ${fmtClass}"
          data-format="${escapeHtml(format)}"
          data-title="${escapeHtml(movieTitle)}"
        >Open all ${escapeHtml(format)} ↗</button>
      `;
    })
    .join("");
}

// One row per store, with a colour-coded lookup link per given format.
function buildStoreRowsHtml(
  movieTitle: string,
  formats: StoreFormat[]
): string {
  return STORE_SEARCHES.map(({ name, build }) => {
    const linksHtml = build(movieTitle, formats)
      .map((deal) => {
        const fmtClass =
          FORMAT_FMT_CLASS[deal.format] ?? FORMAT_FMT_CLASS["Physical"];
        return `
          <a
            href="${deal.url}"
            target="_blank"
            rel="noopener noreferrer"
            class="store-link ${fmtClass}"
            title="${escapeHtml(`${name} — ${deal.format}`)}"
          >${escapeHtml(deal.format)}</a>
        `;
      })
      .join("");

    return `
      <div class="store-link-row">
        <span class="store-link-row__name">${escapeHtml(name)}</span>
        <span class="store-link-row__links">${linksHtml}</span>
      </div>
    `;
  }).join("");
}

// Condensed store links markup for the finder result: "open all" controls above
// a full list of per-store lookup rows.
function buildStoreLinksHtml(movieTitle: string): string {
  const formats = selectedFormats();
  if (formats.length === 0) {
    return `
      <p class="px-6 py-5 text-sm font-black tracking-wide" style="color: var(--fg);">
        No formats selected.
      </p>
    `;
  }

  return `
    <div class="px-6 py-5">
      <div class="store-link-openall">
        <span class="brut-label">Open all stores</span>
        ${buildOpenAllChipsHtml(movieTitle, formats)}
      </div>
      <div class="flex flex-col gap-2">${buildStoreRowsHtml(
        movieTitle,
        formats
      )}</div>
    </div>
  `;
}

function renderStoreLinks(movieTitle: string): void {
  currentMovieTitle = movieTitle;
  storeLinksContainer.innerHTML = buildStoreLinksHtml(movieTitle);
  storeLinksContainer.classList.remove("hidden");
}

// Open-all buttons live inside dynamically rendered containers, so delegate.
// Each button carries its own title, so a single handler serves both pages.
function handleOpenAllClick(e: Event): void {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(
    ".open-all-btn"
  );
  if (btn?.dataset.format && btn.dataset.title) {
    openAllForFormat(btn.dataset.title, btn.dataset.format);
  }
}

storeLinksContainer.addEventListener("click", handleOpenAllClick);

// ─── Wishlist ─────────────────────────────────────────────────────────────────

interface WishlistItem {
  id: number;
  title: string;
  year: string;
  poster_path: string | null;
  // The formats the user wants to buy this film in. Drives the per-card
  // open-all chips and per-store lookup rows, independent of the global setting.
  formats: string[];
}

// A movie as shown in the finder, before it carries its own wishlist formats.
type FinderMovie = Omit<WishlistItem, "formats">;

// The movie currently shown in the finder, so it can be saved to the wishlist.
let currentMovie: FinderMovie | null = null;

// Resolve a stored item's format names to ordered StoreFormat objects.
function itemFormats(item: WishlistItem): StoreFormat[] {
  return STORE_FORMATS.filter((f) => item.formats.includes(f.format));
}

function loadWishlist(): WishlistItem[] {
  try {
    const raw = localStorage.getItem("bf-wishlist");
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        // Normalise older entries saved before per-item formats existed.
        return (parsed as WishlistItem[]).map((m) => ({
          ...m,
          formats: Array.isArray(m.formats) ? m.formats : [...ALL_FORMATS],
        }));
      }
    }
  } catch {
    /* ignore */
  }
  return [];
}

function saveWishlist(items: WishlistItem[]): void {
  localStorage.setItem("bf-wishlist", JSON.stringify(items));
}

function isInWishlist(id: number): boolean {
  return loadWishlist().some((m) => m.id === id);
}

function toggleWishlist(movie: FinderMovie): void {
  const items = loadWishlist();
  const idx = items.findIndex((m) => m.id === movie.id);
  if (idx >= 0) {
    items.splice(idx, 1);
  } else {
    // Seed new entries from the global format selection, falling back to all.
    const selected = selectedFormats().map((f) => f.format);
    items.unshift({
      ...movie,
      formats: selected.length > 0 ? selected : [...ALL_FORMATS],
    });
  }
  saveWishlist(items);
  updateWishlistCount();
  updateWishlistToggleButton();
  renderWishlist();
}

function removeFromWishlist(id: number): void {
  saveWishlist(loadWishlist().filter((m) => m.id !== id));
  updateWishlistCount();
  updateWishlistToggleButton();
  renderWishlist();
}

// Add or remove a single format for one wishlist item, preserving the canonical
// format order. Returns the updated item, or null if it no longer exists.
function setItemFormat(
  id: number,
  format: string,
  on: boolean
): WishlistItem | null {
  const items = loadWishlist();
  const item = items.find((m) => m.id === id);
  if (!item) return null;
  const set = new Set(item.formats);
  if (on) set.add(format);
  else set.delete(format);
  item.formats = ALL_FORMATS.filter((f) => set.has(f));
  saveWishlist(items);
  return item;
}

// Reflect the saved/unsaved state on the finder's add-to-wishlist button.
function updateWishlistToggleButton(): void {
  const btn = document.getElementById("wishlist-toggle");
  if (!(btn instanceof HTMLButtonElement) || !currentMovie) return;
  const saved = isInWishlist(currentMovie.id);
  btn.textContent = saved ? "♥ In wishlist" : "♡ Add to wishlist";
  btn.classList.toggle("brut-toggle--active", saved);
}

function updateWishlistCount(): void {
  const n = loadWishlist().length;
  wishlistCount.textContent = String(n);
  wishlistCount.classList.toggle("hidden", n === 0);
}

// The "open all" chips + store rows for one wishlist item, given its formats.
function buildWishlistActionsHtml(m: WishlistItem): string {
  const formats = itemFormats(m);
  if (formats.length === 0) {
    return `<span class="wishlist-no-fmt">No formats — add one →</span>`;
  }
  return buildOpenAllChipsHtml(m.title, formats);
}

function buildWishlistRowsHtml(m: WishlistItem): string {
  return buildStoreRowsHtml(m.title, itemFormats(m));
}

// A toggle pill per format for picking which formats to buy this film in.
function buildFormatPickerHtml(m: WishlistItem): string {
  return STORE_FORMATS.map(({ format }) => {
    const fmtClass = FORMAT_FMT_CLASS[format] ?? FORMAT_FMT_CLASS["Physical"];
    const on = m.formats.includes(format);
    return `
      <label class="wishlist-fmt-opt ${fmtClass} ${
      on ? "wishlist-fmt-opt--on" : ""
    }">
        <input
          type="checkbox"
          class="wishlist-fmt-check"
          data-id="${m.id}"
          data-format="${escapeHtml(format)}"
          ${on ? "checked" : ""}
        />
        <span>${escapeHtml(format)}</span>
      </label>
    `;
  }).join("");
}

// Compact wishlist card: poster + title, inline open-all chips for the chosen
// formats, an editable format picker, and collapsed per-store lookups.
function renderWishlist(): void {
  const items = loadWishlist();
  wishlistEmpty.classList.toggle("hidden", items.length > 0);

  wishlistList.innerHTML = items
    .map((m) => {
      const safeTitle = escapeHtml(m.title);
      const poster = m.poster_path
        ? `<img
             src="${TMDB_IMAGE_BASE_SMALL}${m.poster_path}"
             alt="${safeTitle} poster"
             class="wishlist-card__poster"
           />`
        : `<div class="wishlist-card__poster wishlist-card__poster--empty"></div>`;
      return `
        <article class="brut-card overflow-hidden" data-id="${m.id}">
          <div class="wishlist-card__head">
            ${poster}
            <div class="min-w-0 flex-1">
              <h3 class="text-lg font-black tracking-wide leading-tight" style="color: var(--fg);">${safeTitle}</h3>
              <p class="brut-label mt-1">${escapeHtml(m.year)}</p>
            </div>
            <div class="wishlist-card__actions">${buildWishlistActionsHtml(
              m
            )}</div>
            <button
              type="button"
              class="brut-toggle shrink-0 wishlist-fmt-btn"
              data-id="${m.id}"
              aria-expanded="false"
              title="Choose formats"
            >Formats</button>
            <button
              type="button"
              class="brut-toggle shrink-0 wishlist-remove"
              data-id="${m.id}"
              aria-label="Remove from wishlist"
              title="Remove from wishlist"
            >✕</button>
          </div>
          <div class="wishlist-formats hidden">
            <span class="brut-label">Buy in</span>
            ${buildFormatPickerHtml(m)}
          </div>
          <details class="wishlist-stores">
            <summary class="wishlist-stores__summary">Search individual stores</summary>
            <div class="wishlist-stores__body">${buildWishlistRowsHtml(m)}</div>
          </details>
        </article>
      `;
    })
    .join("");
}

// Re-render only the format-driven parts of one card, so the format picker
// panel stays open while the user toggles formats.
function refreshWishlistCard(item: WishlistItem): void {
  const card = wishlistList.querySelector(
    `article[data-id="${item.id}"]`
  );
  if (!card) return;
  const actions = card.querySelector(".wishlist-card__actions");
  if (actions) actions.innerHTML = buildWishlistActionsHtml(item);
  const body = card.querySelector(".wishlist-stores__body");
  if (body) body.innerHTML = buildWishlistRowsHtml(item);
  card
    .querySelectorAll<HTMLLabelElement>(".wishlist-fmt-opt")
    .forEach((opt) => {
      const input = opt.querySelector<HTMLInputElement>(".wishlist-fmt-check");
      opt.classList.toggle("wishlist-fmt-opt--on", !!input?.checked);
    });
}

// Delegate open-all chips, remove, and the format-picker toggle.
wishlistList.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;

  const remove = target.closest<HTMLButtonElement>(".wishlist-remove");
  if (remove?.dataset.id) {
    removeFromWishlist(Number(remove.dataset.id));
    return;
  }

  const fmtBtn = target.closest<HTMLButtonElement>(".wishlist-fmt-btn");
  if (fmtBtn) {
    const panel = fmtBtn
      .closest("article")
      ?.querySelector(".wishlist-formats");
    if (panel) {
      const open = panel.classList.toggle("hidden");
      fmtBtn.setAttribute("aria-expanded", String(!open));
      fmtBtn.classList.toggle("brut-toggle--active", !open);
    }
    return;
  }

  handleOpenAllClick(e);
});

// Toggling a format checkbox updates that item and refreshes its links in place.
wishlistList.addEventListener("change", (e) => {
  const check = (e.target as HTMLElement).closest<HTMLInputElement>(
    ".wishlist-fmt-check"
  );
  if (!check?.dataset.id || !check.dataset.format) return;
  const item = setItemFormat(
    Number(check.dataset.id),
    check.dataset.format,
    check.checked
  );
  if (item) refreshWishlistCard(item);
});

// ─── Page navigation ──────────────────────────────────────────────────────────

function showPage(page: "finder" | "wishlist"): void {
  const wishlist = page === "wishlist";
  finderPage.classList.toggle("hidden", wishlist);
  wishlistPage.classList.toggle("hidden", !wishlist);
  wishlistPage.classList.toggle("flex", wishlist);
  navFinderBtn.classList.toggle("brut-toggle--active", !wishlist);
  navWishlistBtn.classList.toggle("brut-toggle--active", wishlist);
  if (wishlist) renderWishlist();
}

navFinderBtn.addEventListener("click", () => showPage("finder"));
navWishlistBtn.addEventListener("click", () => showPage("wishlist"));

document.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("#wishlist-toggle");
  if (btn && currentMovie) toggleWishlist(currentMovie);
});

updateWishlistCount();

// Re-render links live and persist when the format selection changes.
for (const { checkboxId } of STORE_FORMATS) {
  document.getElementById(checkboxId)?.addEventListener("change", () => {
    const s = loadSettings();
    s.formats = STORE_FORMATS.filter(({ checkboxId: id }) => {
      const el = document.getElementById(id);
      return el instanceof HTMLInputElement && el.checked;
    }).map(({ format }) => format);
    saveSettings(s);
    if (currentMovieTitle) renderStoreLinks(currentMovieTitle);
  });
}

function renderError(message: string): void {
  movieInfoContainer.innerHTML = `
    <div class="flex flex-col items-center gap-4 py-12 px-6 text-center">
      <span class="text-5xl font-black select-none" style="color: #cc0000;">!</span>
      <p class="text-sm font-bold tracking-wide" style="color: #cc0000;">${escapeHtml(
        message
      )}</p>
    </div>
  `;
  movieInfoContainer.classList.remove("hidden");
}

// ─── Main handler ─────────────────────────────────────────────────────────────

async function renderMovie(movieId: number): Promise<void> {
  const [details, credits] = await Promise.all([
    fetchMovieDetails(movieId),
    fetchMovieCredits(movieId),
  ]);

  const director = findDirector(credits);
  renderMovieInfo(details, director);

  renderStoreLinks(details.title);
}

// Fetch + render a single movie by id, with loading state and error handling.
async function loadMovie(movieId: number): Promise<void> {
  hideSuggestions();
  clearContainers();
  setLoading(true);
  try {
    await renderMovie(movieId);
  } catch (err) {
    renderError(
      err instanceof Error ? err.message : "An unexpected error occurred."
    );
  } finally {
    setLoading(false);
  }
}

async function handleSearch(query: string): Promise<void> {
  hideSuggestions();
  clearContainers();
  setLoading(true);
  try {
    const results = await searchMovies(query);
    const topResult = results[0];
    if (topResult === undefined) {
      renderError(`No movies found for "${query}". Try a different title.`);
      return;
    }
    await renderMovie(topResult.id);
  } catch (err) {
    renderError(
      err instanceof Error ? err.message : "An unexpected error occurred."
    );
  } finally {
    setLoading(false);
  }
}

searchForm.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (query.length === 0) return;
  void handleSearch(query);
});

// ─── Autocomplete ───────────────────────────────────────────────────────────

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 250;
const MAX_SUGGESTIONS = 8;

let debounceTimer: number | undefined;
let suggestionSeq = 0;
let suggestions: TmdbSearchResult[] = [];
let activeIndex = -1;

function hideSuggestions(): void {
  searchSuggestions.classList.add("hidden");
  searchSuggestions.innerHTML = "";
  searchInput.setAttribute("aria-expanded", "false");
  suggestions = [];
  activeIndex = -1;
}

function renderSuggestions(results: TmdbSearchResult[]): void {
  suggestions = results;
  activeIndex = -1;

  if (results.length === 0) {
    hideSuggestions();
    return;
  }

  searchSuggestions.innerHTML = results
    .map((r, i) => {
      const year = r.release_date?.split("-")[0] || "—";
      const poster = r.poster_path
        ? `<img class="brut-suggestion__poster" src="${TMDB_IMAGE_BASE_SMALL}${r.poster_path}" alt="" />`
        : `<div class="brut-suggestion__poster"></div>`;
      return `
        <li class="brut-suggestion" role="option" data-index="${i}">
          ${poster}
          <div class="min-w-0">
            <div class="brut-suggestion__title truncate">${escapeHtml(
              r.title
            )}</div>
            <div class="brut-suggestion__year">${escapeHtml(year)}</div>
          </div>
        </li>`;
    })
    .join("");

  searchSuggestions.classList.remove("hidden");
  searchInput.setAttribute("aria-expanded", "true");
}

async function fetchSuggestions(query: string): Promise<void> {
  const seq = ++suggestionSeq;
  try {
    const results = await searchMovies(query);
    if (seq !== suggestionSeq) return; // a newer request superseded this one
    renderSuggestions(results.slice(0, MAX_SUGGESTIONS));
  } catch {
    hideSuggestions();
  }
}

function setActive(index: number): void {
  const items = Array.from(
    searchSuggestions.querySelectorAll<HTMLElement>(".brut-suggestion")
  );
  if (items.length === 0) return;
  activeIndex = (index + items.length) % items.length;
  items.forEach((el, i) =>
    el.classList.toggle("brut-suggestion--active", i === activeIndex)
  );
  items[activeIndex].scrollIntoView({ block: "nearest" });
}

searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim();
  window.clearTimeout(debounceTimer);
  if (query.length < MIN_QUERY_LENGTH) {
    hideSuggestions();
    return;
  }
  debounceTimer = window.setTimeout(() => {
    void fetchSuggestions(query);
  }, DEBOUNCE_MS);
});

searchInput.addEventListener("keydown", (e: KeyboardEvent) => {
  if (searchSuggestions.classList.contains("hidden")) return;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    setActive(activeIndex + 1);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    setActive(activeIndex - 1);
  } else if (e.key === "Enter") {
    const chosen = suggestions[activeIndex];
    if (chosen) {
      e.preventDefault();
      searchInput.value = chosen.title;
      void loadMovie(chosen.id);
    }
  } else if (e.key === "Escape") {
    hideSuggestions();
  }
});

// mousedown (not click) so selection fires before the input loses focus
searchSuggestions.addEventListener("mousedown", (e: MouseEvent) => {
  const li = (e.target as HTMLElement).closest(".brut-suggestion");
  if (!(li instanceof HTMLElement)) return;
  e.preventDefault();
  const chosen = suggestions[Number(li.dataset.index)];
  if (chosen) {
    searchInput.value = chosen.title;
    void loadMovie(chosen.id);
  }
});

document.addEventListener("click", (e) => {
  if (!searchForm.contains(e.target as Node)) hideSuggestions();
});
