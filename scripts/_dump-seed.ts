import * as fs from 'fs';
import * as path from 'path';
import { generateSeedListings } from '../src/data/seed';

const listings = generateSeedListings();
const accounts = listings.map((l) => ({
  id: l.accountId,
  email: `${l.slug}@sample.wedoura.local`,
  displayName: l.name,
  listingId: l.id,
}));

const out = path.resolve(
  __dirname,
  '../../../wedoura/server/scripts/web/listings-seed-data.json',
);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ accounts, listings }));
const pub = listings.filter((l) => l.status === 'published').length;
console.log(
  JSON.stringify({
    out,
    total: listings.length,
    published: pub,
    bytes: fs.statSync(out).size,
  }),
);
