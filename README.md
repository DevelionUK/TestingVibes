# Testing Vibes

A Phaser 4 game with a loading screen, a main menu, and a collection of software-testing mini games.

## Run locally

```sh
npm install
npm run dev
```

## Games

- **Terms of Agreement** deals six random terms and asks four definition questions per round.
- **Bug Hunter** is a 60-second top-down game. Move with WASD, the arrow keys, or tap a destination. Ten base defects are in the round: four are visible at the start, then one hidden defect is revealed every seven seconds. Tools can reveal one early; bumping into a teammate adds one defect to the total and reveals up to three hidden defects. Special-object counts and spawn timing are configurable.

Finding a defect has a 10% chance to trigger a regression that adds two more defects. Bug Hunter object counts, points, effects, and popup messages are configured in `src/games/bugHunterConfig.js`.

## Build for deployment

```sh
npm run build
```

Deploy the contents of `dist/` at the site root or under a subdirectory.
