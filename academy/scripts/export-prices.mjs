// Writes public/api/prices.json — the prices the payment server charges.
// Runs automatically before every build (see "prebuild" in package.json).
import { writeFileSync } from 'node:fs';
import { COURSES } from '../src/data/courses.js';

const prices = Object.fromEntries(
  COURSES.map((c) => [c.id, { title: c.title, zar: c.price, usd: c.priceUsd }]),
);
writeFileSync(new URL('../public/api/prices.json', import.meta.url), JSON.stringify(prices, null, 2) + '\n');
console.log('prices.json:', Object.entries(prices).map(([id, p]) => `${id} R${p.zar}/US$${p.usd}`).join(', '));
