import "./style.css";

const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY as string;

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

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
const loadingSpinner = document.getElementById(
  "loading-spinner"
) as HTMLDivElement;
const movieInfoContainer = document.getElementById(
  "movie-info"
) as HTMLDivElement;
const hmvDealsContainer = document.getElementById(
  "hmv-deals"
) as HTMLDivElement;
const amazonDealsContainer = document.getElementById(
  "amazon-deals"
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
  GrillagesExtrabold: "GrillagesExtrabold', 'Arial Black', Arial, sans-serif",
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

// ─── Settings persistence ─────────────────────────────────────────────────────

type Settings = { dark: boolean; fontPrimary: string; fontSecondary: string };

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem("bf-settings");
    if (raw) return JSON.parse(raw) as Settings;
  } catch {
    /* ignore */
  }
  return {
    dark: window.matchMedia("(prefers-color-scheme: dark)").matches,
    fontPrimary: "GrillagesBold",
    fontSecondary: "GrillagesThin",
  };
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

// ─── Utilities ────────────────────────────────────────────────────────────────

function setLoading(active: boolean): void {
  loadingSpinner.classList.toggle("hidden", !active);
}

function clearContainers(): void {
  movieInfoContainer.innerHTML = "";
  hmvDealsContainer.innerHTML = "";
  amazonDealsContainer.innerHTML = "";
  movieInfoContainer.classList.add("hidden");
  hmvDealsContainer.classList.add("hidden");
  amazonDealsContainer.classList.add("hidden");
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

async function searchMovie(query: string): Promise<TmdbSearchResult | null> {
  const url =
    `${TMDB_BASE}/search/movie` +
    `?query=${encodeURIComponent(query)}` +
    `&api_key=${TMDB_API_KEY}` +
    `&language=en-US&page=1&include_adult=false`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDb search failed (${res.status})`);

  const data = (await res.json()) as TmdbSearchResponse;
  return data.results[0] ?? null;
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

// Neither HMV nor Amazon can be scraped from the browser: HMV serves a
// Cloudflare 403 to every CORS proxy, and Amazon blocks cross-origin reads
// while reserving live prices for its server-signed Product Advertising API.
// So for both stores we generate format-specific deep-links — one click lands
// the user on a pre-filtered results page where the live prices are shown.

interface StoreFormat {
  format: string;
  checkboxId: string;
  hmvFormat: string;
  amazonKeywords: string;
}

const STORE_FORMATS: StoreFormat[] = [
  {
    format: "4K UHD",
    checkboxId: "fmt-4k",
    hmvFormat: "4K+Ultra+HD+Blu-ray",
    amazonKeywords: "4K UHD Blu-ray",
  },
  {
    format: "Steelbook",
    checkboxId: "fmt-steelbook",
    hmvFormat: "Steelbook",
    amazonKeywords: "Steelbook Blu-ray",
  },
  {
    format: "Blu-ray",
    checkboxId: "fmt-bluray",
    hmvFormat: "Blu-ray",
    amazonKeywords: "Blu-ray",
  },
  {
    format: "DVD",
    checkboxId: "fmt-dvd",
    hmvFormat: "DVD",
    amazonKeywords: "DVD",
  },
];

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

function buildAmazonSearchLinks(movieTitle: string): StoreDeal[] {
  return selectedFormats().map(({ format, amazonKeywords }) => ({
    title: movieTitle,
    format,
    price: "Search Amazon",
    url:
      `https://www.amazon.co.uk/s?k=` +
      `${encodeURIComponent(`${movieTitle} ${amazonKeywords}`)}&i=dvd`,
  }));
}

// ─── Rendering ────────────────────────────────────────────────────────────────

const FORMAT_BADGE: Record<string, string> = {
  "4K UHD": "brut-badge brut-badge--4k",
  "Blu-ray": "brut-badge brut-badge--bluray",
  DVD: "brut-badge brut-badge--dvd",
  Steelbook: "brut-badge brut-badge--steelbook",
  Physical: "brut-badge brut-badge--physical",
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
         class="text-xs font-black uppercase tracking-wide underline"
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
          <h2 class="text-2xl font-black uppercase tracking-wide leading-tight" style="color: var(--fg);">${safeTitle}</h2>
          <p class="brut-label mt-1">${year}</p>
        </div>
        ${
          genresHtml
            ? `<div class="flex flex-wrap gap-1.5">${genresHtml}</div>`
            : ""
        }
        <p class="text-sm leading-relaxed line-clamp-4"
           style="color: var(--fg); opacity: 0.8; font-family: Georgia, serif; font-weight: normal;"
        >${safeOverview}</p>
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span class="brut-label block mb-1">Director</span>
            <span class="font-black text-sm uppercase" style="color: var(--fg);">${safeDirector}</span>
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

interface StoreConfig {
  name: string;
  container: HTMLDivElement;
  fallbackUrl: (movieTitle: string) => string;
  brandHeaderClass: string;
  dealLinkClass: string;
  arrowColor: string;
}

const HMV_STORE: StoreConfig = {
  name: "HMV",
  container: hmvDealsContainer,
  fallbackUrl: (t) =>
    `https://hmv.com/search?searchTerms=${encodeURIComponent(t)}`,
  brandHeaderClass: "brut-brand-header--hmv",
  dealLinkClass: "brut-deal-link brut-deal-link--hmv",
  arrowColor: "#cc0000",
};

const AMAZON_STORE: StoreConfig = {
  name: "Amazon",
  container: amazonDealsContainer,
  fallbackUrl: (t) =>
    `https://www.amazon.co.uk/s?k=${encodeURIComponent(t)}&i=dvd`,
  brandHeaderClass: "brut-brand-header--amazon",
  dealLinkClass: "brut-deal-link brut-deal-link--amazon",
  arrowColor: "#ff9900",
};

function renderStoreDeals(
  store: StoreConfig,
  deals: StoreDeal[],
  movieTitle: string
): void {
  const { container, name, brandHeaderClass, dealLinkClass, arrowColor } =
    store;
  const safeTitle = escapeHtml(movieTitle);

  const brandHeader = `
    <div class="flex items-center gap-4 px-6 py-4 ${brandHeaderClass}">
      <h3 class="text-xl font-black uppercase tracking-widest">${escapeHtml(
        name
      )}</h3>
      <p class="text-xs font-black uppercase tracking-widest opacity-70">Physical Media Search</p>
    </div>
  `;

  if (deals.length === 0) {
    container.innerHTML = `
      ${brandHeader}
      <div class="flex flex-col items-center gap-3 py-8 px-6 text-center">
        <p class="text-sm font-black uppercase tracking-wide" style="color: var(--fg);">
          No formats selected.
        </p>
        <a
          href="${store.fallbackUrl(movieTitle)}"
          target="_blank"
          rel="noopener noreferrer"
          class="brut-btn px-4 py-2 text-xs"
        >Search ${escapeHtml(name)} directly ↗</a>
      </div>
    `;
    container.classList.remove("hidden");
    return;
  }

  const cardsHtml = deals
    .map((deal) => {
      const badgeClass = FORMAT_BADGE[deal.format] ?? FORMAT_BADGE["Physical"];
      return `
        <a
          href="${deal.url}"
          target="_blank"
          rel="noopener noreferrer"
          class="${dealLinkClass}"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="${badgeClass} flex-shrink-0">${escapeHtml(
        deal.format
      )}</span>
            <span class="text-sm font-bold truncate uppercase" style="color: var(--fg);">
              ${escapeHtml(deal.title)}
            </span>
          </div>
          <span class="text-xs font-black uppercase tracking-wide whitespace-nowrap flex-shrink-0"
                style="color: ${arrowColor};">
            ${escapeHtml(deal.price)} →
          </span>
        </a>
      `;
    })
    .join("");

  container.innerHTML = `
    ${brandHeader}
    <div class="px-6 pt-4 pb-1">
      <p class="brut-label">${deals.length} format${
    deals.length === 1 ? "" : "s"
  } · ${safeTitle}</p>
    </div>
    <div class="px-6 pb-6 pt-3 flex flex-col gap-2">${cardsHtml}</div>
    <div class="px-6 pb-4" style="border-top: 2px solid var(--bd); margin-top: 0; padding-top: 0.75rem;">
      <p class="brut-label text-center">Each link opens a pre-filtered ${escapeHtml(
        name
      )} search · Live prices shown on ${escapeHtml(name)}</p>
    </div>
  `;

  container.classList.remove("hidden");
}

function renderError(message: string): void {
  movieInfoContainer.innerHTML = `
    <div class="flex flex-col items-center gap-4 py-12 px-6 text-center">
      <span class="text-5xl font-black select-none" style="color: #cc0000;">!</span>
      <p class="text-sm font-bold uppercase tracking-wide" style="color: #cc0000;">${escapeHtml(
        message
      )}</p>
    </div>
  `;
  movieInfoContainer.classList.remove("hidden");
}

// ─── Main handler ─────────────────────────────────────────────────────────────

async function handleSearch(query: string): Promise<void> {
  clearContainers();
  setLoading(true);

  try {
    const topResult = await searchMovie(query);
    if (topResult === null) {
      renderError(`No movies found for "${query}". Try a different title.`);
      return;
    }

    const [details, credits] = await Promise.all([
      fetchMovieDetails(topResult.id),
      fetchMovieCredits(topResult.id),
    ]);

    const director = findDirector(credits);
    renderMovieInfo(details, director);

    renderStoreDeals(
      HMV_STORE,
      buildHmvSearchLinks(details.title),
      details.title
    );
    renderStoreDeals(
      AMAZON_STORE,
      buildAmazonSearchLinks(details.title),
      details.title
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";
    renderError(message);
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
