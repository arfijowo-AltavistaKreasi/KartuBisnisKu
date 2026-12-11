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

The user-facing application continues to use its existing Lovable Auth and Supabase setup. The
separate `/dashboard` and `/master` admin routes use Cloudflare Access and D1. Admin D1 records are
metadata only; they do not update live user accounts, memberships, or cards.
