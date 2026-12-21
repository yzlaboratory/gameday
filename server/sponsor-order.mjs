export const SPONSOR_REROLL_MS = 10 * 60 * 1000;

export function sponsorRerollBucket(now = new Date()) {
  return Math.floor(now.getTime() / SPONSOR_REROLL_MS);
}

function fnv1a(input) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function seededUnit(bucket, sponsor) {
  const hash = fnv1a(`${bucket}|${sponsor.id}|${sponsor.name}`);
  return (hash + 1) / 4294967297;
}

function weightedKey(bucket, sponsor) {
  const weight = Math.max(1, sponsor.weight ?? 1);
  return seededUnit(bucket, sponsor) ** (1 / weight);
}

export function orderPublicSponsors(sponsors, now = new Date()) {
  const bucket = sponsorRerollBucket(now);
  return [...sponsors]
    .map((sponsor) => ({ sponsor, key: weightedKey(bucket, sponsor) }))
    .sort((a, b) => {
      if (b.key !== a.key) return b.key - a.key;
      return a.sponsor.id - b.sponsor.id;
    })
    .map(({ sponsor }) => sponsor);
}
