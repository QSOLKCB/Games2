# Blade Circuit contributor notes

The campaign is a later preview enhancement. Keep the isolated menu in `src/tour.js` consistent with the other standalone packages. Run [campaign checks](../tests/campaigns.test.mjs) and the packaged browser checks when changing progression.

Follow the [repository policy](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md), [game roadmap](ROADMAP.md) and [preserved catalogue](../docs/GAME_IDEAS.md).

Keep simulation and rendering separate. Use the pinned leaf modules in `vendor/vanillajs/` and retain their notices. Gameplay and audio must run from the installed package without external requests. Keep input cancellation and game-only cache scope covered through the cabinet. Keep original art, sounds and rules with the game.

Implementation PR #9 landed on `main`. Polish PR #11 landed on the implementation branch. Verify the polish against the current cabinet before it lands on `main`. The owner tests the deployed preview and decides its initial release.
