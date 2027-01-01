# vedavid

For adhyayana and the study of the Vedas, at vedavid.udapaana.in.

- `static/data` holds the texts. It is made from the repository `udapaana/data`, and is not edited by hand:
  `python3 scripts/take.py <where that repository is>`, then commit.
- `bun run dev` runs the site. `bun run serve`, after `bun run build`, runs it with the review and its database.
- `bun run test` tries the change of script on every text.
- A push to `main` deploys it (`.github/workflows/deploy.yml`). The repository needs the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
  `INVITE_KEY`, a long word of one's own, lets its holder invite paṇḍitas at `/invite`.
