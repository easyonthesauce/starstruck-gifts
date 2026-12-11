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
