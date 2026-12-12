# Testing Vibes

A Phaser 4 game with a loading screen, a main menu, and a collection of software-testing mini games.

## Run locally

```sh
npm install
npm run dev
```

## Games

- **Terms of Agreement** deals six random terms and asks four definition questions per round.
- **Bug Hunter** is a 60-second top-down game. Move with WASD, the arrow keys, or tap a destination. Five special objects appear at the start; another is added every 10 seconds. Collect defects and insights, avoid hazards, and watch out for tool and teammate effects.

Finding a defect has a 10% chance to trigger a regression that adds two more defects. Bug Hunter object counts, points, effects, and popup messages are configured in `src/games/bugHunterConfig.js`.

## Build for deployment

```sh
npm run build
```

Deploy the contents of `dist/` at the site root or under a subdirectory.
