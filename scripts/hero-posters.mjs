// Encodes the hero stills (src/assets/hero/*.png, captured from the live particle scene)
// into small static AVIF + WebP files in public/hero/. Run: node scripts/hero-posters.mjs
import sharp from 'sharp';

for (const [name, width] of [['mobile', 640], ['desktop', 1920]]) {
  const src = `src/assets/hero/hero-poster-${name}.png`;
  const avif = await sharp(src).resize({ width }).avif({ quality: 45 }).toFile(`public/hero/poster-${name}.avif`);
  const webp = await sharp(src).resize({ width }).webp({ quality: 50 }).toFile(`public/hero/poster-${name}.webp`);
  console.log(name, `avif ${(avif.size / 1024).toFixed(1)} KB`, `webp ${(webp.size / 1024).toFixed(1)} KB`);
}
