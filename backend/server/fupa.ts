import { logger } from "./logger.ts";
const TEAM_SLUG = process.env.FUPA_TEAM_SLUG || "sv-thalexweiler-m1";
const CLUB_SLUG = process.env.FUPA_CLUB_SLUG || "sv-thalexweiler";
const UA = "svthalexweiler-website/1.0 (+https://svthalexweiler.de)";
const CACHE_TTL_MS = 60 * 60 * 1000;

interface FupaTeamName {
  full?: string;
  middle?: string;
  short?: string;
}

interface FupaImage {
  path?: string;
  svg?: boolean;
}

interface FupaTeamRef {
  slug?: string;
  clubSlug?: string;
  level?: number;
  name?: FupaTeamName;
  image?: FupaImage;
}

interface RawStanding {
  rank?: number;
  matches?: number;
  wins?: number;
  draws?: number;
  defeats?: number;
  ownGoals?: number;
  againstGoals?: number;
  goalDifference?: number;
  points?: number;
  penaltyPoints?: number;
  team?: FupaTeamRef;
}

interface RawStandingsResponse {
  standings?: RawStanding[];
}

interface RawMatch {
  id?: number;
  slug?: string;
  kickoff: string;
  section?: string;
  flags?: unknown;
  homeTeam?: FupaTeamRef;
  awayTeam?: FupaTeamRef;
  round?: {
    type?: string;
    competitionSeason?: { name?: string; shortName?: string };
  };
}

interface RawTeamSeason {
  id?: number;
  competition?: {
    slug?: string;
    name?: string;
    season?: { name?: string };
  };
}

interface StandingsPayload {
  fetchedAt: string;
  competition: { slug: string; name: string; season: string };
  standings: unknown[];
}

interface FixturesPayload {
  fetchedAt: string;
  fixtures: unknown[];
}

interface FupaResponse {
  statusCode: number;
  body: string;
  headers?: Record<string, string>;
}

const ROMAN_NUMERALS = [
  "",
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
];

function teamDisplayName(team?: FupaTeamRef): string {
  const base = team?.name?.full ?? team?.name?.middle ?? "";
  const level = team?.level;
  if (!base || !level || level <= 1) return base;
  const suffix = ROMAN_NUMERALS[level] ?? String(level);
  if (base.endsWith(` ${suffix}`)) return base;
  return `${base} ${suffix}`;
}

function proxiedLogoUrl(image?: FupaImage): string | null {
  if (!image?.path) return null;
  const upstream = `${image.path}100x100.${image.svg ? "svg" : "png"}`;
  return `/api/fupa/logo?url=${encodeURIComponent(upstream)}`;
}

const memCache: {
  standings: { payload: StandingsPayload | null; fetchedAt: number };
  fixtures: { payload: FixturesPayload | null; fetchedAt: number };
} = {
  standings: { payload: null, fetchedAt: 0 },
  fixtures: { payload: null, fetchedAt: 0 },
};

const FUPA_API_ORIGIN = "https://api.fupa.net";
const FUPA_PATH_RE = /^\/v1\/[A-Za-z0-9/_.%-]+$/;

function isAllowedFupaUrl(url: URL): boolean {
  return (
    url.protocol === "https:" &&
    url.hostname === "api.fupa.net" &&
    url.origin === FUPA_API_ORIGIN &&
    url.pathname.startsWith("/v1/") &&
    !url.pathname.includes("..")
  );
}

function buildFupaUrl(path: string, query?: Record<string, string>): URL {
  if (!FUPA_PATH_RE.test(path) || path.includes("..")) {
    throw new Error("Invalid FuPa API path");
  }
  const url = new URL(path, FUPA_API_ORIGIN);
  if (!isAllowedFupaUrl(url)) {
    throw new Error("Invalid FuPa API origin");
  }
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }
  }
  return url;
}

async function fupaGet<T>(url: URL): Promise<T> {
  if (!isAllowedFupaUrl(url)) {
    throw new Error("FuPa API origin not allowed");
  }
  const res = await fetch(url.toString(), {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`FuPa ${url.pathname} → HTTP ${res.status}`);
  return (await res.json()) as T;
}

function ok(body: unknown): FupaResponse {
  return {
    statusCode: 200,
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  };
}

function reshapeStandings(raw: RawStandingsResponse) {
  const rows = Array.isArray(raw?.standings) ? raw.standings : [];
  return rows.map((r) => ({
    rank: r.rank,
    matches: r.matches,
    wins: r.wins,
    draws: r.draws,
    defeats: r.defeats,
    goalsFor: r.ownGoals,
    goalsAgainst: r.againstGoals,
    goalDifference: r.goalDifference,
    points: r.points,
    penaltyPoints: r.penaltyPoints ?? 0,
    team: {
      slug: r.team?.slug,
      clubSlug: r.team?.clubSlug,
      name: teamDisplayName(r.team),
      shortName: r.team?.name?.short ?? "",
      logo: proxiedLogoUrl(r.team?.image),
    },
    isOwnClub: r.team?.clubSlug === CLUB_SLUG,
  }));
}

function isCancelled(match: RawMatch | null | undefined): boolean {
  const flags = match?.flags;
  if (!flags) return false;
  if (typeof flags === "string")
    return /cancel|postponed|abgesagt|verlegt|closed.door/i.test(flags);
  if (Array.isArray(flags))
    return flags.some((f) =>
      /cancel|postponed|abgesagt|verlegt|closed.door/i.test(String(f)),
    );
  if (typeof flags === "object") {
    const record = flags as Record<string, unknown>;
    return Boolean(record.cancelled || record.postponed || record.hidden);
  }
  return false;
}

function isUpcoming(match: RawMatch, now: number): boolean {
  if (match.section === "POST") return false;
  const kickoff = new Date(match.kickoff).getTime();
  return Number.isFinite(kickoff) && kickoff + 2.5 * 60 * 60 * 1000 > now;
}

function isLive(match: RawMatch, now: number): boolean {
  const kickoff = new Date(match.kickoff).getTime();
  return (
    match.section !== "POST" &&
    kickoff <= now &&
    now - kickoff < 2.5 * 60 * 60 * 1000
  );
}

function ourSideFor(match: RawMatch): "home" | "away" | null {
  if (match.homeTeam?.clubSlug === CLUB_SLUG) return "home";
  if (match.awayTeam?.clubSlug === CLUB_SLUG) return "away";
  return null;
}

function categoryFor(match: RawMatch): string {
  if (match.round?.type === "cup") return "Pokal";
  return "Liga";
}

function reshapeFixtures(raw: RawMatch[]) {
  const now = Date.now();
  return raw
    .filter((m) => !isCancelled(m))
    .filter((m) => isUpcoming(m, now) || isLive(m, now))
    .map((m) => ({
      id: m.id,
      slug: m.slug,
      kickoff: m.kickoff,
      home: {
        name: teamDisplayName(m.homeTeam),
        shortName: m.homeTeam?.name?.short ?? "",
        clubSlug: m.homeTeam?.clubSlug,
        logo: proxiedLogoUrl(m.homeTeam?.image),
      },
      away: {
        name: teamDisplayName(m.awayTeam),
        shortName: m.awayTeam?.name?.short ?? "",
        clubSlug: m.awayTeam?.clubSlug,
        logo: proxiedLogoUrl(m.awayTeam?.image),
      },
      ourSide: ourSideFor(m),
      competition: m.round?.competitionSeason?.name ?? "",
      competitionShort: m.round?.competitionSeason?.shortName ?? "",
      category: categoryFor(m),
      live: isLive(m, now),
    }))
    .sort(
      (a, b) =>
        new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime(),
    );
}

async function fetchTeamSeason(): Promise<RawTeamSeason> {
  return fupaGet<RawTeamSeason>(
    buildFupaUrl(`/v1/teams/${encodeURIComponent(TEAM_SLUG)}`),
  );
}

async function fetchStandings(): Promise<StandingsPayload | null> {
  const cached = memCache.standings;
  const standingsCacheAge = Date.now() - cached.fetchedAt;
  if (cached.payload && standingsCacheAge >= 0 && standingsCacheAge < CACHE_TTL_MS) {
    return cached.payload;
  }
  try {
    const team = await fetchTeamSeason();
    const competitionSlug = team?.competition?.slug;
    if (!competitionSlug) throw new Error("no competition slug on team");
    const raw = await fupaGet<RawStandingsResponse>(
      buildFupaUrl("/v1/standings", { competition: competitionSlug }),
    );
    const payload: StandingsPayload = {
      fetchedAt: new Date().toISOString(),
      competition: {
        slug: competitionSlug,
        name: team.competition?.name ?? "",
        season: team.competition?.season?.name ?? "",
      },
      standings: reshapeStandings(raw),
    };
    memCache.standings = { payload, fetchedAt: Date.now() };
    return payload;
  } catch (err) {
    logger.error({ err }, "FuPa standings ingest failed");
    return cached.payload ?? null;
  }
}

async function fetchFixtures(): Promise<FixturesPayload | null> {
  const cached = memCache.fixtures;
  const fixturesCacheAge = Date.now() - cached.fetchedAt;
  if (cached.payload && fixturesCacheAge >= 0 && fixturesCacheAge < CACHE_TTL_MS) {
    return cached.payload;
  }
  try {
    const team = await fetchTeamSeason();
    const teamSeasonId = Number(team?.id);
    if (!Number.isInteger(teamSeasonId) || teamSeasonId <= 0) {
      throw new Error("no teamseason id");
    }
    const raw = await fupaGet<RawMatch[]>(
      buildFupaUrl(`/v1/teams/${teamSeasonId}/matches`, {
        flavor: "current",
      }),
    );
    const payload: FixturesPayload = {
      fetchedAt: new Date().toISOString(),
      fixtures: reshapeFixtures(raw),
    };
    memCache.fixtures = { payload, fetchedAt: Date.now() };
    return payload;
  } catch (err) {
    logger.error({ err }, "FuPa fixtures ingest failed");
    return cached.payload ?? null;
  }
}

export function peekFixtures(): FixturesPayload | null {
  return memCache.fixtures.payload;
}

export function peekStandings(): StandingsPayload | null {
  return memCache.standings.payload;
}

export async function handler(event?: {
  rawPath?: string;
  path?: string;
}): Promise<FupaResponse> {
  const rawPath = event?.rawPath || event?.path || "";
  if (rawPath.endsWith("/standings")) {
    const data = await fetchStandings();
    return ok(data ?? { fetchedAt: null, competition: null, standings: [] });
  }
  if (rawPath.endsWith("/fixtures")) {
    const data = await fetchFixtures();
    return ok(data ?? { fetchedAt: null, fixtures: [] });
  }
  return { statusCode: 404, body: "not found" };
}
