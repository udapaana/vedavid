# vedavid

For adhyayana and the study of the Vedas, at vedavid.udapaana.in.

- `static/data` holds the texts. It is made from the repository `udapaana/data`, and is not edited by hand:
  `python3 scripts/take.py <where that repository is>`, then commit.
- `npm run dev` runs the site. `npm run serve`, after `npm run build`, runs it with the review and its database.
- `npm test` tries the change of script on every text.
- A push to `main` deploys it (`.github/workflows/deploy.yml`). The repository needs the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
  `INVITE_KEY`, a long word of one's own, lets its holder invite paṇḍitas at `/invite`.
