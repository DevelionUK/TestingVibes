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
- **The Many Types of Testing** presents original illustrations for 20 testing types. Each round asks 10 randomly selected types in alphabetical order, with eight answer options per question.

Finding a defect has a 10% chance to trigger a regression that adds two more defects. Bug Hunter object counts, points, effects, and popup messages are configured in `src/games/bugHunterConfig.js`.

## Deployment

The GitHub Actions workflow builds and deploys the site over FTPS when changes are pushed to `main`. You can also run it manually from the Actions tab. It runs the tests before deploying the contents of `dist/` to `/public_html/testingvibes/`.

Add these repository Actions secrets before the first deployment:

- `FTP_SERVER`: `activities.r-adams.co.uk`
- `FTP_USERNAME`: your FTP account username
- `FTP_PASSWORD`: your FTP account password
