import fs from 'node:fs';
import path from 'node:path';

const HOST = 'iodye.com';
const KEY = 'b08f64685b4c4856a02d2e6715ef4d77';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_PATH = path.resolve(process.cwd(), 'out/sitemap.xml');

async function main() {
  if (!fs.existsSync(SITEMAP_PATH)) {
    console.error('out/sitemap.xml not found. Run "npm run build" first.');
    process.exit(1);
  }

  const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
  const urlList = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1].trim());

  if (urlList.length === 0) {
    console.error('No <loc> URLs found inside out/sitemap.xml.');
    process.exit(1);
  }

  console.log(`Submitting ${urlList.length} URLs to IndexNow...`);
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList,
    }),
  });

  const body = await response.text();
  console.log(`IndexNow status: ${response.status} ${response.statusText}`);
  if (body) console.log(body);

  if (!response.ok) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
