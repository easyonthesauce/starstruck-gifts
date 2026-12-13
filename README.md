This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Personalised star maps

`/star-map` lets a buyer pick a place, date and time, preview the night sky, and pay with Stripe Checkout. After payment, `/star-map/download` checks the Stripe session and serves a print-ready PNG and SVG. It needs no database.

Environment variables:

- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`: Stripe keys (already used by the store)
- `NEXT_PUBLIC_BASE_URL`: the live address, for example `https://starstruck.gifts`
- `STAR_MAP_PRICE_CENTS`: price in Australian cents (defaults to `1900`, A$19)
- `RESEND_API_KEY` and `STAR_MAP_FROM_EMAIL`: optional; when set, buyers are emailed their download link

Place search uses Open-Meteo's free geocoding API. Star data comes from d3-celestial; see `src/lib/starmap/DATA-LICENSE.md`.

### Printed and framed star maps (Prodigi)

Buyers can also order an A3 printed poster (A$49) or a 30 x 40 cm framed print (A$119), with free postage in Australia.
These options only appear on `/star-map` once Prodigi is set up, so the site keeps selling the digital download
until then.

How an order flows: Stripe Checkout collects an Australian shipping address and phone number, then the Stripe
webhook sends the order to Prodigi's print API. Prodigi downloads a 300 dpi PNG from
`/api/star-map/print-file?session_id=…`, which only works for paid print orders. The Stripe session id is used as
Prodigi's idempotency key, so a retried webhook never prints twice. The Prodigi order id is saved on the Stripe
payment's metadata as `prodigi_order_id`.

Settings:

| Variable | What it's for |
| --- | --- |
| `PRODIGI_API_KEY` | API key from the Prodigi dashboard. Leave unset to sell digital only. |
| `PRODIGI_API_URL` | Defaults to `https://api.prodigi.com/v4.0`. Use `https://api.sandbox.prodigi.com/v4.0` with a sandbox key to test without printing. |
| `PRODIGI_POSTER_SKU` | Prodigi SKU for the A3 poster. Copy it from the Prodigi product catalogue. |
| `PRODIGI_FRAMED_SKU` | Prodigi SKU for a 30 x 40 cm (12 x 16 in) framed print that's made in Australia. |
| `PRODIGI_FRAME_COLOR` | Frame colour for the framed SKU, default `black`. |
| `PRODIGI_SHIPPING` | Prodigi shipping method: `Budget`, `Standard` (default), `Express` or `Overnight`. |
| `STAR_MAP_POSTER_PRICE_CENTS` | Poster price in AUD cents, default `4900`. |
| `STAR_MAP_FRAMED_PRICE_CENTS` | Framed price in AUD cents, default `11900`. |

Print files are rendered on the server with `@resvg/resvg-js`, using the bundled Libre Baskerville font
(SIL Open Font License, in `src/lib/starmap/fonts/`).
