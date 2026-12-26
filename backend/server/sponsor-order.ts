export const SPONSOR_REROLL_MS = 10 * 60 * 1000;

export interface WeightedSponsor {
  id: number;
  name: string;
  weight?: number | null;
}

export function sponsorRerollBucket(now = new Date()): number {
  return Math.floor(now.getTime() / SPONSOR_REROLL_MS);
}

function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.codePointAt(i) ?? 0;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function seededUnit(bucket: number, sponsor: WeightedSponsor): number {
  const hash = fnv1a(`${bucket}|${sponsor.id}|${sponsor.name}`);
  return (hash + 1) / 4294967297;
}

function weightedKey(bucket: number, sponsor: WeightedSponsor): number {
  const weight = Math.max(1, sponsor.weight ?? 1);
  return seededUnit(bucket, sponsor) ** (1 / weight);
}

export function orderPublicSponsors<T extends WeightedSponsor>(
  sponsors: T[],
  now = new Date(),
): T[] {
  const bucket = sponsorRerollBucket(now);
  return [...sponsors]
    .map((sponsor) => ({ sponsor, key: weightedKey(bucket, sponsor) }))
    .sort((a, b) => {
      if (b.key !== a.key) return b.key - a.key;
      return a.sponsor.id - b.sponsor.id;
    })
    .map(({ sponsor }) => sponsor);
}
