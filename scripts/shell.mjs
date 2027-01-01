// After the build. Cloudflare Pages answers an address that is no file with index.html, unless there is a 404.html: so the shell is the one and not the other.
import fs from 'node:fs';
const out = '.svelte-kit/cloudflare';
fs.renameSync(`${out}/404.html`, `${out}/index.html`);
const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
const large = files.filter((f) => fs.statSync(`${f.parentPath}/${f.name}`).size > 25 * 1024 * 1024);
if (files.length > 20000 || large.length) throw new Error(`Cloudflare Pages takes 20,000 files of 25 MB at most: ${files.length} files, too large: ${large.map((f) => f.name)}`);
console.log(`${files.length} files`);
