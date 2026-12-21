# Passport to the World's Games

Play the world. Collect the journey.

A browser-based collection of traditional games linked by a persistent passport
of country stamps, based on PRD v1.2 (Dec 19, 2026).

**Current state:** landing page only. Games are built one at a time from here,
starting with the Wave 1 flagship.

## Wave 1

| Stamp | Games |
| --- | --- |
| West Africa (Nigeria & Ghana) | Oware (flagship) |
| Philippines | Sungka, plus a guessing game |
| India | Pachisi/Chaupar, Snakes & Ladders, Dumb Charades |
| South Korea (bonus stamp) | Yut Nori |

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm start
```

Deployed on Vercel from this repository (pushes to the production branch deploy automatically).

## Structure

- `app/` — Next.js App Router pages and global styles
- `components/art.tsx` — original illustrated artwork (world map, flags, destination scenes, game icons). No stock photography, per the PRD's rights review.
- `lib/content.ts` — all user-facing copy and the destination/game catalogue, kept out of components so languages can be added later (English only at launch).

## Product rules (from the PRD)

- Guest play first; lightweight accounts save the passport.
- Private rooms, bots, and asynchronous turns — no public matchmaking at launch.
- Child-safe by design: preset phrases only, no free-text chat with strangers.
- No real-money gaming, loot boxes, or pay-to-win. Stamps are earn-only.
- Cultural notes and rules reviewed by local advisors before a game ships.
