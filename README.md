# vedavid

For adhyayana and the study of the Vedas, at vedavid.udapaana.in.

- `static/data` holds the texts. It is made from the repository `udapaana/data`, and is not edited by hand:
  `python3 scripts/take.py <where that repository is>`, then commit.
- `bun run dev` runs the site. `bun run serve`, after `bun run build`, runs it with the review and its database.
- `bun run test` tries the change of script on every text, and sees that the fonts hold every sign.
- `static/fonts` is made by `python3 scripts/fonts.py` (it needs `fonttools` and `brotli`): one font for each script, each with all its accents.
  After new data, if the test names a sign without a font, run it again.
- Cloudflare Pages builds and deploys every push to `main` by itself: `bun install && bun run build`, from `.svelte-kit/cloudflare`.
  (The repository can be deployed as a Worker too, as `wrangler.jsonc` says; but a Worker cannot have the address while the DNS of udapaana.in is not at Cloudflare.)
- The review needs a D1 database bound as `DB` in the settings of the Pages project, and a secret `INVITE_KEY`, a long word of one's own, which lets its holder invite paṇḍitas at `/invite`.
