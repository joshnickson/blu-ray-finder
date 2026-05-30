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
  // HMV uses a `format` facet value; Amazon just appends keywords to the query.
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
  { format: "DVD", checkboxId: "fmt-dvd", hmvFormat: "DVD", amazonKeywords: "DVD" },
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
      `&searchcategory=&categories=format&format=${encodeURIComponent(hmvFormat)}`,
  }));
}

function buildAmazonSearchLinks(movieTitle: string): StoreDeal[] {
  return selectedFormats().map(({ format, amazonKeywords }) => ({
    title: movieTitle,
    format,
    price: "Search Amazon",
    // `i=dvd` scopes the search to Amazon's "DVD & Blu-ray" store.
    url:
      `https://www.amazon.co.uk/s?k=` +
      `${encodeURIComponent(`${movieTitle} ${amazonKeywords}`)}&i=dvd`,
  }));
}

// ─── Rendering ────────────────────────────────────────────────────────────────

const FORMAT_BADGE: Record<string, string> = {
  "4K UHD": "bg-purple-600 text-white",
  "Blu-ray": "bg-blue-600 text-white",
  DVD: "bg-slate-500 text-white",
  Steelbook: "bg-yellow-500 text-black",
  Physical: "bg-green-700 text-white",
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
         class="w-full sm:w-44 h-auto rounded-xl object-cover shadow-lg flex-shrink-0"
       />`
    : `<div class="w-full sm:w-44 h-64 rounded-xl bg-slate-700 flex items-center justify-center flex-shrink-0">
         <span class="text-slate-500 text-xs">No poster</span>
       </div>`;

  const imdbHtml = details.imdb_id
    ? `<a
         href="https://www.imdb.com/title/${details.imdb_id}/"
         target="_blank"
         rel="noopener noreferrer"
         class="inline-flex items-center gap-1 text-yellow-400 hover:text-yellow-300 transition-colors text-sm font-medium"
       >IMDb ↗</a>`
    : `<span class="text-slate-600 text-sm">N/A</span>`;

  const genresHtml = details.genres
    .map(
      (g) =>
        `<span class="px-2 py-0.5 rounded-full text-xs bg-slate-700 text-slate-300">${escapeHtml(
          g.name
        )}</span>`
    )
    .join("");

  const ratingPct = Math.round(details.vote_average * 10);

  movieInfoContainer.innerHTML = `
    <div class="flex flex-col sm:flex-row gap-6">
      ${posterHtml}
      <div class="flex flex-col gap-3 min-w-0">
        <div>
          <h2 class="text-2xl font-bold text-white leading-tight">${safeTitle}</h2>
          <p class="text-slate-400 text-sm mt-0.5">${year}</p>
        </div>
        ${
          genresHtml
            ? `<div class="flex flex-wrap gap-1.5">${genresHtml}</div>`
            : ""
        }
        <p class="text-slate-300 text-sm leading-relaxed line-clamp-4">${safeOverview}</p>
        <div class="grid grid-cols-2 gap-x-6 gap-y-3 text-sm mt-1">
          <div>
            <span class="block text-slate-500 text-xs uppercase tracking-wide mb-0.5">Director</span>
            <span class="text-slate-200 font-medium">${safeDirector}</span>
          </div>
          <div>
            <span class="block text-slate-500 text-xs uppercase tracking-wide mb-0.5">Runtime</span>
            <span class="text-slate-200 font-medium">${formatRuntime(
              details.runtime
            )}</span>
          </div>
          <div>
            <span class="block text-slate-500 text-xs uppercase tracking-wide mb-1">Rating</span>
            <div class="flex items-center gap-2">
              <div class="flex-1 bg-slate-700 rounded-full h-1.5 max-w-24">
                <div class="bg-yellow-400 h-1.5 rounded-full" style="width:${ratingPct}%"></div>
              </div>
              <span class="text-slate-200 font-medium text-xs">${details.vote_average.toFixed(
                1
              )}</span>
            </div>
          </div>
          <div>
            <span class="block text-slate-500 text-xs uppercase tracking-wide mb-0.5">IMDb</span>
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
}

const HMV_STORE: StoreConfig = {
  name: "HMV",
  container: hmvDealsContainer,
  fallbackUrl: (t) =>
    `https://hmv.com/search?searchTerms=${encodeURIComponent(t)}`,
};

const AMAZON_STORE: StoreConfig = {
  name: "Amazon",
  container: amazonDealsContainer,
  fallbackUrl: (t) =>
    `https://www.amazon.co.uk/s?k=${encodeURIComponent(t)}&i=dvd`,
};

function renderStoreDeals(
  store: StoreConfig,
  deals: StoreDeal[],
  movieTitle: string
): void {
  const { container, name } = store;
  const safeTitle = escapeHtml(movieTitle);

  if (deals.length === 0) {
    container.innerHTML = `
      <div class="flex flex-col items-center gap-2 py-8 text-center">
        <span class="text-4xl select-none">📭</span>
        <p class="text-slate-400 text-sm">
          No formats selected — pick a format above to search ${escapeHtml(
            name
          )} for
          <span class="text-white font-medium">${safeTitle}</span>.
        </p>
        <a
          href="${store.fallbackUrl(movieTitle)}"
          target="_blank"
          rel="noopener noreferrer"
          class="text-blue-400 hover:text-blue-300 text-sm transition-colors mt-1"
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
          class="group flex items-center justify-between gap-4 p-4 rounded-xl
                 bg-slate-800 border border-slate-700
                 hover:border-blue-500 hover:bg-slate-750 transition-all duration-150"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="px-2.5 py-1 rounded-md text-xs font-bold flex-shrink-0 ${badgeClass}">
              ${escapeHtml(deal.format)}
            </span>
            <span class="text-slate-200 text-sm truncate group-hover:text-white transition-colors">
              ${escapeHtml(deal.title)}
            </span>
          </div>
          <div class="flex items-center flex-shrink-0">
            <span class="text-blue-400 text-sm group-hover:text-blue-300 transition-colors">
              ${escapeHtml(deal.price)} ↗
            </span>
          </div>
        </a>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-white">Search ${escapeHtml(
        name
      )} by Format</h3>
      <span class="text-xs text-slate-500 bg-slate-700 px-2.5 py-1 rounded-full">
        ${deals.length} format${deals.length === 1 ? "" : "s"}
      </span>
    </div>
    <div class="flex flex-col gap-2">${cardsHtml}</div>
    <p class="mt-4 text-xs text-slate-600 text-center">
      Each link opens a pre-filtered ${escapeHtml(
        name
      )} search · Live prices shown on ${escapeHtml(name)} directly
    </p>
  `;

  container.classList.remove("hidden");
}

function renderError(message: string): void {
  movieInfoContainer.innerHTML = `
    <div class="flex flex-col items-center gap-3 py-10 text-center">
      <span class="text-4xl select-none">⚠️</span>
      <p class="text-red-400 text-sm max-w-sm">${escapeHtml(message)}</p>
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

    // Fetch details and credits in parallel
    const [details, credits] = await Promise.all([
      fetchMovieDetails(topResult.id),
      fetchMovieCredits(topResult.id),
    ]);

    const director = findDirector(credits);
    renderMovieInfo(details, director);

    renderStoreDeals(HMV_STORE, buildHmvSearchLinks(details.title), details.title);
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
