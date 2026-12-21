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

function shuffleKey(bucket, sponsor) {
  return fnv1a(`${bucket}|${sponsor.id}|${sponsor.name}`);
}

export function orderPublicSponsors(sponsors, now = new Date()) {
  const bucket = sponsorRerollBucket(now);
  return [...sponsors]
    .map((sponsor) => ({ sponsor, key: shuffleKey(bucket, sponsor) }))
    .sort((a, b) => {
      const weightDiff = (b.sponsor.weight ?? 0) - (a.sponsor.weight ?? 0);
      if (weightDiff !== 0) return weightDiff;
      if (a.key !== b.key) return a.key - b.key;
      return a.sponsor.id - b.sponsor.id;
    })
    .map(({ sponsor }) => sponsor);
}
