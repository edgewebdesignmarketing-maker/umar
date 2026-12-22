// Writes the rendered page into dist/index.html, so search engines and visitors
// without JavaScript get the full text.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
const dist = new URL('../dist/', import.meta.url);
const { render } = await import(new URL('.ssr/entry-server.js', dist));
const page = new URL('index.html', dist);
const client = readFileSync(page, 'utf8');
if (!client.includes('<!--app-->')) throw new Error('index.html has no <!--app--> marker');
writeFileSync(page, client.replace('<!--app-->', () => render()));
rmSync(new URL('.ssr/', dist), { recursive: true });
console.log('prerendered dist/index.html');
