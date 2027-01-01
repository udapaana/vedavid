# vedavid

For adhyayana and the study of the Vedas, at vedavid.udapaana.in.

- `static/data` holds the texts. It is made from the repository `udapaana/data`, and is not edited by hand:
  `python3 scripts/take.py <where that repository is>`, then commit.
- `bun run dev` runs the site. `bun run serve`, after `bun run build`, runs it with the review and its database.
- `bun run test` tries the change of script on every text.
- Cloudflare builds and deploys every push to `main` by itself: `bun run build`, then `bunx wrangler deploy`, as `wrangler.jsonc` says.
- The review needs a D1 database bound as `DB` (see `wrangler.jsonc`), and a secret `INVITE_KEY`, a long word of one's own, which lets its holder invite paṇḍitas at `/invite`.
