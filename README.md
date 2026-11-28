# Rabbit Hole

Rabbit Hole is a browser-first daily connection game. Players connect two distant entities through one verified intermediate link, then compare rarity, speed and originality.

## Included in this MVP

- Original animated retro cave world with CRT, parallax, dust, lantern and rabbit motion
- Daily Descent with one scored attempt per browser/day
- Endless practice puzzles
- Direct-edge validation against a curated, sourced relationship graph
- Rarity, speed, originality and total scoring
- Local streaks, history, archive and share results
- Guest-first 2–10 player lobby prototype
- Settings for sound, CRT effects and reduced motion
- Ad-supported layout and a one-time $5 ad-free upgrade flow
- Responsive mobile and desktop layouts

## Run locally

This is a dependency-free static app. Serve the repository root with any static web server:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173`.

## Production wiring still required

The UI deliberately does not fake external services. Before launch, connect:

1. **Realtime rooms** — a WebSocket or realtime database for shared lobbies, round timers, synchronized reveals and reconnects.
2. **Authentication** — Google/email login plus guest-progress merge.
3. **Payments** — a Stripe Payment Link or Checkout Session for the one-time $5 ad-free entitlement.
4. **Entitlements** — server-side ownership tied to user accounts so ad-free follows the player across devices.
5. **Puzzle API** — a moderated graph store with canonical entity IDs, edge sources, usage counts and appeals.
6. **Ads** — replace the sample banner with the selected ad network and consent controls.

## Validation model

Answers are not accepted because an AI can narrate a plausible connection. A valid answer must form two explicit graph edges:

`start → submitted entity → destination`

Every edge has a human-readable relationship and a source receipt. Generic similarities such as “both famous” are not graph edges.

## Monetization behavior

Ads are shown by default. The upgrade modal presents a $5 one-time ad-free purchase, but no payment is collected until a production Stripe checkout URL is connected.

## Visual identity

The game uses an original “underground broadcast” look: navy caves, cyan/pink signal colors, pixel geometry, CRT scanlines and a burrowing rabbit. No third-party game assets are included.
