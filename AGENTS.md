<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Card templates are data in `src/lib/templates.ts` (colours, effects, lowest tier); `BusinessCard` is the single renderer for preview, demo and public card. Why: a new template must not need a new component.
- Template colours are applied as inline styles from that data; app chrome uses the semantic tokens in `src/styles.css`. Why: per-card palettes are user content, not theme.
- Cards are stored in Cloudflare D1 and reached only through the API routes in `src/routes/api/` (`/api/cards/publish`, `/api/cards/:slug`, `/api/cards/track`, `/api/cards/stats`) and the server helpers in `src/lib/cards-d1.server.ts`. Why: the card link must open on any phone, so browser storage is never the source of truth.
- Plan names and prices (Founder and normal, in rupiah) and `FOUNDER_SLOTS` live only in `src/lib/templates.ts`; `src/lib/pricing.ts` derives the current offer, formatted price and WhatsApp confirmation text from them. Why: prices must not drift between screens.
- QRIS images are the owner's uploaded files mapped per plan and price in `src/lib/qris.ts`; never generate a QR for payment. Why: each image carries a locked amount for the owner's merchant account.
- Sign-in is email and password handled by `src/lib/auth.server.ts` and stored in D1 (`app_users`, `user_sessions`) with an HttpOnly `kb_session` cookie. A user may only ask for a paid plan (`POST /api/user/upgrade`, marks pending); only the admin dashboard changes a plan (`user.set-tier` or a paid order in `src/lib/admin-d1.ts`, one year and a Founder slot). Why: a user must not be able to give themselves a paid plan.
- Membership reads and writes from the browser go through `src/lib/membership.ts`. Why: one place for query keys and row mapping.
- What each tier allows (link limit, fonts, button colour, footer, QR, gallery, floating WA) lives only in `TIER_RULES` in `src/lib/templates.ts`, and `applyTierRules` in `src/lib/cards.ts` enforces it for the editor, the renderer and publishing. Why: a tier limit must not be re-implemented per screen.
- Link buttons are an ordered `links` list on the card (one per type, types in `LINK_TYPES`); "Simpan Kontak" is a link type and counts toward the limit. Why: users choose and order their own buttons.
