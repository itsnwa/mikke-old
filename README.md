# Mikke

Scoreboard for the darts game "Mickey Mouse". Live at https://mikke.itsnwa.com. Add it to your home screen and it runs full screen, works offline and keeps the game if the phone locks or the app is closed.

## How to play

- Rows: 20–14, T (any triple), D (any double), B (bull). One column per player.
- Tap a row in the current player's column to add a mark. Three marks close it.
- Tapping a row you've closed gives points to everyone who hasn't closed it: the number for 20–14, 25 for bull. For T and D you pick which number (3× or 2× its value, bull on D is 50).
- Points are bad. You win by closing every row with the lowest score (on a tie, whoever closed everything first).
- "Next" passes the turn; tapping a name does too. Undo has no limit.
- "Play again" starts a new game with last place throwing first.

## Development

```sh
npm install
npm run dev      # dev server
npm test         # rules tests (Vitest)
npm run build    # type-check + production build to dist/
```

- Vue 3 + TypeScript + Vite, PWA via `vite-plugin-pwa`.
- `src/game/rules.ts` holds all scoring rules as pure functions. A game is a list of players and a list of actions; state is derived by replaying them, so undo just drops the last action.
- `src/game/store.ts` wraps it in Vue state and saves to `localStorage`.
- The service worker is served at `/service-worker.js`, the same path as the old Vue CLI version, so existing installs update to this one.

Deployed with cube deploy (`cube.json`): pushing to `master` builds and publishes.
