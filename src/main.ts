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

function buildHmvSearchLinks(movieTitle: string): StoreDeal[] {
  return selectedFormats().map(({ format, hmvFormat }) => ({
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

// Builds one format-specific deal per selected format, appending each format's
// keywords to the title and routing the combined query through `urlFor`. Shared
// by every plain-text store search (Amazon, Rarewaves, Zavvi, Arrow Films).
function buildKeywordSearchLinks(
  movieTitle: string,
  label: string,
  urlFor: (query: string) => string
): StoreDeal[] {
  return selectedFormats().map(({ format, keywords }) => ({
    title: movieTitle,
    format,
    price: label,
    url: urlFor(`${movieTitle} ${keywords}`),
  }));
}

function buildAmazonSearchLinks(movieTitle: string): StoreDeal[] {
  return buildKeywordSearchLinks(
    movieTitle,
    "Search Amazon",
    (q) => `https://www.amazon.co.uk/s?k=${encodeURIComponent(q)}&i=dvd`
  );
}

function buildRarewavesSearchLinks(movieTitle: string): StoreDeal[] {
  return buildKeywordSearchLinks(
    movieTitle,
    "Search Rarewaves",
    (q) =>
      `https://www.rarewaves.com/search?q=${encodeURIComponent(q)}&page=1&view=36&grid_list=grid-view&sort_by=manual&filter=type_Blu-ray`
  );
}

function buildZavviSearchLinks(movieTitle: string): StoreDeal[] {
  return buildKeywordSearchLinks(
    movieTitle,
    "Search Zavvi",
    (q) =>
      `https://www.zavvi.com/search/?q=${encodeURIComponent(q)}&facetFilters=categoryLevel2%3ADVD+and+Blu-Ray%7CcategoryLevel3%3ABlu-ray`
  );
}

function buildArrowSearchLinks(movieTitle: string): StoreDeal[] {
  return buildKeywordSearchLinks(
    movieTitle,
    "Search Arrow",
    (q) => `https://www.arrowfilms.com/search?q=${encodeURIComponent(q)}`
  );
}

// ─── Rendering ────────────────────────────────────────────────────────────────

const FORMAT_BADGE: Record<string, string> = {
  "4K UHD": "brut-badge brut-badge--4k",
  "Blu-ray": "brut-badge brut-badge--bluray",
  DVD: "brut-badge brut-badge--dvd",
  Steelbook: "brut-badge brut-badge--steelbook",
  Physical: "brut-badge brut-badge--physical",
};

const FORMAT_OPEN_ALL_CLASS: Record<string, string> = {
  "4K UHD": "open-all-btn--4k",
  "Blu-ray": "open-all-btn--bluray",
  DVD: "open-all-btn--dvd",
  Steelbook: "open-all-btn--steelbook",
  Physical: "open-all-btn--physical",
};

function renderMovieInfo(details: TmdbMovieDetails, director: string): void {
  const safeTitle = escapeHtml(details.title);
  const year = details.release_date?.split("-")[0] ?? "N/A";
  const safeOverview = escapeHtml(details.overview);
  const safeDirector = escapeHtml(director);

  const posterUrl = details.poster_path
    ? `${TMDB_IMAGE_BASE}${details.poster_path}`
    : null;

  const posterHtml = posterUrl
    ? `<img
         src="${posterUrl}"
         alt="${safeTitle} poster"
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
          <h2 class="text-2xl font-black tracking-wide leading-tight" style="color: var(--fg);">${safeTitle}</h2>
          <p class="brut-label mt-1">${year}</p>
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
}

// Every store builds a list of format-specific search links for a title.
const STORE_SEARCHES: {
  name: string;
  build: (title: string) => StoreDeal[];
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

// Open a search tab at every store for a single format.
function openAllForFormat(format: string): void {
  if (!currentMovieTitle) return;
  for (const { build } of STORE_SEARCHES) {
    const deal = build(currentMovieTitle).find((d) => d.format === format);
    if (deal) window.open(deal.url, "_blank", "noopener");
  }
}

// Condensed store links: one row per store with a colour-coded badge link per
// selected format, plus an "open all" control per format above the list.
function renderStoreLinks(movieTitle: string): void {
  currentMovieTitle = movieTitle;
  const formats = selectedFormats();

  if (formats.length === 0) {
    storeLinksContainer.innerHTML = `
      <p class="px-6 py-5 text-sm font-black tracking-wide" style="color: var(--fg);">
        No formats selected.
      </p>
    `;
    storeLinksContainer.classList.remove("hidden");
    return;
  }

  const openAllHtml = formats
    .map(
      ({ format }) => {
        const fmtClass = FORMAT_OPEN_ALL_CLASS[format] ?? "";
        return `
        <button
          type="button"
          class="brut-btn px-3 py-1.5 text-xs open-all-btn ${fmtClass}"
          data-format="${escapeHtml(format)}"
        >Open all ${escapeHtml(format)} ↗</button>
      `;
      }
    )
    .join("");

  const rowsHtml = STORE_SEARCHES.map(({ name, build }) => {
    const linksHtml = build(movieTitle)
      .map((deal) => {
        const badgeClass =
          FORMAT_BADGE[deal.format] ?? FORMAT_BADGE["Physical"];
        return `
          <a
            href="${deal.url}"
            target="_blank"
            rel="noopener noreferrer"
            class="store-link"
            title="${escapeHtml(`${name} — ${deal.format}`)}"
          ><span class="${badgeClass}">${escapeHtml(deal.format)}</span></a>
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

  storeLinksContainer.innerHTML = `
    <div class="px-6 py-5">
      <div class="store-link-openall">
        <span class="brut-label">Open all stores</span>
        ${openAllHtml}
      </div>
      <div class="flex flex-col gap-2">${rowsHtml}</div>
    </div>
  `;

  storeLinksContainer.classList.remove("hidden");
}

// Open-all buttons live inside the dynamically rendered container, so delegate.
storeLinksContainer.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(
    ".open-all-btn"
  );
  if (btn?.dataset.format) openAllForFormat(btn.dataset.format);
});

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
