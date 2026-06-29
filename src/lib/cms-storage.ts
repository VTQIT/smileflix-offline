export type Role = "admin" | "editor";
import { slugify } from "./slug";

/** Make a unique slug across the given movies list (excluding optional id). */
export const makeUniqueSlug = (title: string, movies: Movie[], excludeId?: string): string => {
  const base = slugify(title) || "movie";
  let slug = base;
  let n = 2;
  const taken = new Set(movies.filter((m) => m.id !== excludeId).map((m) => m.slug));
  while (taken.has(slug)) slug = `${base}-${n++}`;
  return slug;
};

export interface User {
  id: string;
  email: string;
  password: string;
  role: Role;
}

export interface CurrentUser {
  id: string;
  email: string;
  role: Role;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  order: number;
  topTen?: boolean;
  virtual?: boolean;
}

export type AdType = "preroll" | "midroll" | "endroll";

export interface Ad {
  type: AdType;
  url: string;
  timestamp?: number;
  skipAfter: number;
}

export interface Movie {
  id: string;
  title: string;
  slug: string;
  description: string;
  poster: string;
  backdrop: string;
  video: string;
  duration: number;
  categoryId: string;
  published: boolean;
  ads: Ad[];
  createdAt: string;
  year?: number;
  rating?: number;
  featured?: boolean;
  badge?: string;
  weeklyTrendingRank?: number;
}

export interface ApiMovie {
  id: string;
  title: string;
  slug: string;
  description: string;
  poster?: string;
  background?: string;
  thumbnail?: string;
  video: string;
  featured?: boolean;
  published: boolean;
  rating?: number;
  year?: number;
  duration: number | string;
  createdAt?: string | number;
  categoryId?: string;
}

const KEYS = {
  USERS: "smileflex_users",
  CURRENT_USER: "smileflex_current_user",
  MOVIES: "smileflex_movies",
  CATEGORIES: "smileflex_categories",
  SCHEMA: "smileflex_schema_version",
  PLAY_COUNTS: "smileflex_play_counts",
  LAST_PLAYED: "smileflex_last_played",
} as const;

const SCHEMA_VERSION = "10";

export const generateId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};

const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

const mapApiMovieToMovie = (api: ApiMovie): Movie => ({
  id: api.id || generateId(),
  title: api.title || "Untitled",
  slug: api.slug || makeUniqueSlug(api.title || "movie", []),
  description: api.description || "",
  poster: api.poster && api.poster.trim() !== "" ? api.poster : "/placeholder/poster.jpg",
  backdrop: api.background && api.background.trim() !== "" ? api.background : "/placeholder/background.jpg",
  video: api.video || "",
  duration: typeof api.duration === "number" ? api.duration : (parseInt(String(api.duration)) || 120),
  categoryId: api.categoryId && api.categoryId.trim() !== "" ? api.categoryId : "3",
  published: api.published !== false,
  ads: [],
  createdAt: typeof api.createdAt === "number" 
    ? new Date(api.createdAt * 1000).toISOString() 
    : (api.createdAt || new Date().toISOString()),
  year: api.year,
  rating: api.rating,
  featured: api.featured || false,
  badge: "",
  weeklyTrendingRank: undefined,
});

async function fetchMoviesFromApi(): Promise<Movie[]> {
  try {
    const apiUrl = "http://10.1.0.100:8080/smileflex/api/movies.php";
    console.log("🔍 Fetching from:", apiUrl);

    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    if (data.success === true && Array.isArray(data.movies)) {
      const mappedMovies = data.movies.map((m: any) => mapApiMovieToMovie(m as ApiMovie));
      write(KEYS.MOVIES, mappedMovies);
      console.log(`✅ SUCCESS: Loaded ${mappedMovies.length} movies`);
      return mappedMovies;
    }
  } catch (error) {
    console.error("❌ API Error:", error);
  }
  return read<Movie[]>(KEYS.MOVIES, []);
}

export async function refreshMovies(): Promise<Movie[]> {
  return await fetchMoviesFromApi();
}

export async function initSeedData() {
  if (localStorage.getItem(KEYS.SCHEMA) !== SCHEMA_VERSION) {
    localStorage.removeItem(KEYS.CATEGORIES);
    localStorage.removeItem(KEYS.MOVIES);
    localStorage.setItem(KEYS.SCHEMA, SCHEMA_VERSION);
  }

  if (!localStorage.getItem(KEYS.USERS)) {
    const users: User[] = [
      { id: "1", email: "admin@smileflex.com", password: "admin123", role: "admin" },
      { id: "2", email: "editor@smileflex.com", password: "editor123", role: "editor" },
    ];
    write(KEYS.USERS, users);
  }

  if (!localStorage.getItem(KEYS.CATEGORIES)) {
    const cats: Category[] = [
      { id: "10", name: "My Favorites", slug: "favorites", order: 1, virtual: true },
      { id: "1", name: "Trending Now", slug: "trending", order: 2 },
      { id: "2", name: "SmileFlex Originals", slug: "originals", order: 3 },
      { id: "9", name: "Top 10 This Week", slug: "top-10", order: 4, topTen: true, virtual: true },
      { id: "3", name: "Popular on SmileFlex", slug: "popular", order: 5 },
      { id: "4", name: "Comedy Classics", slug: "comedy", order: 6 },
      { id: "5", name: "Drama Series", slug: "drama", order: 7 },
      { id: "6", name: "Action Packed", slug: "action", order: 8 },
      { id: "7", name: "Romantic Stories", slug: "romance", order: 9 },
      { id: "8", name: "Continue Watching for You", slug: "continue", order: 10, virtual: true },
      { id: "20", name: "AI Generated Movies", slug: "ai-generated", order: 11 },
      { id: "21", name: "Travel and Tours", slug: "travel-tours", order: 12 },
      { id: "22", name: "Documentary", slug: "documentary", order: 13 },
      { id: "23", name: "Sci-Fi", slug: "sci-fi", order: 14 },
      { id: "24", name: "K Drama", slug: "k-drama", order: 15 },
      { id: "25", name: "Filipino Drama", slug: "filipino-drama", order: 16 },
      { id: "26", name: "Hollywood", slug: "hollywood", order: 17 },
      { id: "27", name: "2026", slug: "2026", order: 18 },
      { id: "28", name: "Movie Trailer", slug: "movie-trailer", order: 19 },
      { id: "29", name: "Movie Magic", slug: "movie-magic", order: 20 },
      { id: "30", name: "Short Movies", slug: "short-movies", order: 21 },
      { id: "31", name: "All Vertical", slug: "all-vertical", order: 22 },
      { id: "32", name: "Futurism", slug: "futurism", order: 23 },
      { id: "33", name: "Pop Culture", slug: "pop-culture", order: 24 },
      { id: "34", name: "Star Wars and Star Trek", slug: "star-wars-star-trek", order: 25 },
      { id: "35", name: "Biopick", slug: "biopick", order: 26 },
      { id: "36", name: "The Founders", slug: "the-founders", order: 27 },
      { id: "37", name: "The Billionaires", slug: "the-billionaires", order: 28 },
      { id: "38", name: "Elon Musk", slug: "elon-musk", order: 29 },
      { id: "39", name: "AI Renaissance", slug: "ai-renaissance", order: 30 },
    ];
    write(KEYS.CATEGORIES, cats);
  }

  const cachedMovies = read<Movie[]>(KEYS.MOVIES, []);
  if (cachedMovies.length === 0) {
    await fetchMoviesFromApi();
  }
}

export const getUsers = () => read<User[]>(KEYS.USERS, []);
export const setUsers = (u: User[]) => write(KEYS.USERS, u);
export const getCurrentUser = () => read<CurrentUser | null>(KEYS.CURRENT_USER, null);
export const setCurrentUser = (u: CurrentUser | null) => {
  if (u) write(KEYS.CURRENT_USER, u);
  else localStorage.removeItem(KEYS.CURRENT_USER);
};

export const getMovies = () => read<Movie[]>(KEYS.MOVIES, []);
export const setMovies = (m: Movie[]) => write(KEYS.MOVIES, m);
export const getCategories = () => read<Category[]>(KEYS.CATEGORIES, []);
export const setCategories = (c: Category[]) => write(KEYS.CATEGORIES, c);

export const getPlayCounts = () => read<Record<string, number>>(KEYS.PLAY_COUNTS, {});
export const getLastPlayed = () => read<Record<string, number>>(KEYS.LAST_PLAYED, {});

export const incrementPlayCount = (movieId: string) => {
  const counts = getPlayCounts();
  counts[movieId] = (counts[movieId] || 0) + 1;
  write(KEYS.PLAY_COUNTS, counts);
  const last = getLastPlayed();
  last[movieId] = Date.now();
  write(KEYS.LAST_PLAYED, last);
};

import type { RailSettings } from "./rail-settings";
import { DEFAULT_RAIL_SETTINGS } from "./rail-settings";

const scoreMovie = (
  m: Movie,
  counts: Record<string, number>,
  lastPlayed: Record<string, number>,
  s: RailSettings,
  maxPlayCount: number,
  now: number,
): number => {
  const manual = m.weeklyTrendingRank ? Math.max(0, (11 - m.weeklyTrendingRank) / 10) : 0;
  const plays = maxPlayCount > 0 ? (counts[m.id] || 0) / maxPlayCount : 0;
  const last = lastPlayed[m.id];
  const halfLife = Math.max(1, s.top10RecencyHalfLifeDays);
  const recency = last ? Math.pow(0.5, (now - last) / (halfLife * 86_400_000)) : 0;
  return s.top10WeightManualRank * manual + s.top10WeightPlayCount * plays + s.top10WeightRecency * recency;
};

export const rankTopTen = (
  movies: Movie[],
  counts: Record<string, number>,
  settings: RailSettings = DEFAULT_RAIL_SETTINGS,
  lastPlayed: Record<string, number> = {},
): Movie[] => {
  if (movies.length === 0) return [];
  
  const maxPlay = movies.reduce((m, x) => Math.max(m, counts[x.id] || 0), 0);
  const now = Date.now();
  
  // Score each movie
  const scored = movies.map((m) => ({
    movie: m,
    score: scoreMovie(m, counts, lastPlayed, settings, maxPlay, now)
  }));
  
  // Sort by score (highest first) and remove duplicates by ID
  const uniqueMovies: Movie[] = [];
  const seenIds = new Set<string>();
  
  scored
    .sort((a, b) => b.score - a.score)
    .forEach((item) => {
      if (!seenIds.has(item.movie.id)) {
        seenIds.add(item.movie.id);
        uniqueMovies.push(item.movie);
      }
    });
  
  // Return top 10
  return uniqueMovies.slice(0, 10);
};