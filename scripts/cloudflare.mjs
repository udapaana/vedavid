// Makes what the site needs at Cloudflare, where it is not there yet: the Pages project, the address, the database of the review.
// It changes nothing that exists, and a thing it may not make does not stop the deploy: it says which.
const NAME = 'vedavid', ZONE = 'udapaana.in', HOST = `${NAME}.${ZONE}`;
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, INVITE_KEY: key } = process.env;
if (!token || !account) { console.error('::error::The secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are not set for this repository.'); process.exit(1); }

async function call(path, method = 'GET', body) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/${path}`, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const o = await r.json().catch(() => ({}));
  if (!o.success) throw Object.assign(new Error(o.errors?.map((e) => e.message).join('; ') || `${r.status}`), { status: r.status });
  return o.result;
}
async function step(what, f) {
  try { console.log(`${what}: ${await f()}`); } catch (e) { console.log(`::warning::${what}: not done (${e.message})`); }
}
const pages = `accounts/${account}/pages/projects`;
let project;

await step('project', async () => {
  try { project = await call(`${pages}/${NAME}`); return 'there'; } catch (e) { if (e.status !== 404) throw e; }
  project = await call(pages, 'POST', { name: NAME, production_branch: 'main' });
  return 'made';
});
if (!project) { console.error('::error::There is no Pages project to deploy to.'); process.exit(1); }

await step('address', async () => {
  if ((await call(`${pages}/${NAME}/domains`)).some((d) => d.name === HOST)) return 'there';
  await call(`${pages}/${NAME}/domains`, 'POST', { name: HOST });
  return 'made';
});
await step('address in DNS', async () => {
  const [zone] = await call(`zones?name=${ZONE}`);
  if (!zone) throw new Error(`the token does not see ${ZONE}`);
  const [old] = await call(`zones/${zone.id}/dns_records?name=${HOST}`);
  if (old) return `there (${old.type} ${old.content})`;
  await call(`zones/${zone.id}/dns_records`, 'POST', { type: 'CNAME', name: HOST, content: project.subdomain, proxied: true });
  return 'made';
});
const live = project.deployment_configs?.production ?? {}, want = {};
await step('database of the review', async () => {
  if (live.d1_databases?.DB) return 'there';
  const db = (await call(`accounts/${account}/d1/database?name=${NAME}`)).find((d) => d.name === NAME) ?? (await call(`accounts/${account}/d1/database`, 'POST', { name: NAME }));
  want.d1_databases = { DB: { id: db.uuid } };
  return 'made';
});
if (key) want.env_vars = { INVITE_KEY: { type: 'secret_text', value: key } };
else console.log('::notice::No secret INVITE_KEY: paṇḍitas cannot be invited yet.');
if (Object.keys(want).length) await step('settings', async () => { await call(`${pages}/${NAME}`, 'PATCH', { deployment_configs: { production: want } }); return 'set'; });
