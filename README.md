# KartuBisnisKu

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://kartubisnisku.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/550b59d0-b302-42a0-a658-48a3b633ee4c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Cloudflare Workers

The TanStack Start/Nitro build is configured for Cloudflare Workers. Run `npm run build` to create
the Worker bundle, or `npm run deploy:worker` to build and deploy it with Nitro. Authenticate the
Cloudflare CLI before deploying. Setup instructions for the D1-backed admin routes are in
[`CLOUDFLARE_ACCESS_SETUP.md`](./CLOUDFLARE_ACCESS_SETUP.md).

The user-facing application stores everything in the same Cloudflare D1 database: accounts and
sessions (`app_users`, `user_sessions`), cards (`public_cards`, `card_images`), visit and click
counters (`card_analytics`) and upgrade requests (`card_upgrades`). Sign-in is email and password
with an HttpOnly `kb_session` cookie; no Supabase or Lovable runtime is used.

Apply the schema once per environment:

```sh
npx wrangler d1 migrations apply DB-kartubisku --remote
```

API routes: `POST /api/cards/publish`, `GET /api/cards/:slug`, `POST /api/cards/track`,
`GET /api/cards/stats`, `GET|POST /api/user/auth`, `GET|POST /api/user/card`,
`POST /api/user/upgrade` and `POST /api/ai/copywrite`.

The "Racik Bio & Promo AI" feature calls Gemini (`gemini-2.5-flash`) from the Worker. Set
`GEMINI_API_KEY` as a Worker secret. Without it the endpoint answers 503 and asks the user to write
the text by hand. FREE accounts may call it twice a day; PRO and SUPER PRO up to 30 times a day
(`ai_copy_usage`). The `/dashboard` and `/master` admin routes read the same D1 tables, so
activated plans, published cards, orders and statistics show up there.
