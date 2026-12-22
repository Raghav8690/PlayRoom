# Playroom

Pick a game at `/` or open a game link directly. **Surprise me** shuffles the cards and highlights one game. Select **Play now**, roll again for a different game, or choose manually. Reduced motion skips the shuffle. **How to play** is available on the hub and in each game.

| Game | Players | Path |
| --- | --- | --- |
| Escape Your Past | 1 | `/games/escape-your-past/` |
| Fake Expert | 4–8 | `/games/fake-expert/` |
| Perfect Cut | 1 | `/games/perfect-cut/` |
| One Move | 1 | `/games/one-move/` |

See the [PlayRoom search guide](docs/seo.md) for the SEO audit, Google Search Console verification and the steps for adding a game to the sitemap.

The [hub Worker](worker/hub/index.ts) serves Vite's static pages and forwards room API requests and WebSocket upgrades to the existing Fake Expert Worker through `FAKE_EXPERT`. The room Worker still owns `PrivateRoom`, storage and alarms. The [architecture plan](game_hub_architecture.md) covers deployment and migration.

## Escape Your Past

Choose an emoji and an optional username before starting. On a phone, tap your player below the board to edit it. Steer with the joystick, drag on the board or use WASD or the arrow keys. Hold Boost with a second finger or hold Shift or Space while moving to go 65% faster. Longer survival wins a challenge and points break ties.

Every ten seconds a ghost starts repeating your last route. Avoid dashed start markers. Collect **100 diamonds on each board** to open the gold tunnel. Each pickup earns ten points. The mint bar tracks this board’s goal. Start with ten diamonds available and one ghost at a time. As you collect more, the board offers fewer diamonds, ghost waves can build to six, and horned blocks arrive more often. They stay until you leave that board. Ghosts pass through them.

Steer into the gold spiral on the edge when it opens. Your time and points carry over, and the next board gives you five clear seconds. Orbit Arcade introduces blocks, Crush Club closes the walls, Slip City has ice, Gust Town adds wind and Chaos Core combines all three hazards. The five boards then repeat with faster block arrivals.

Touch a blue eye for **Invisibility** to pass through ghosts for five seconds. A yellow bolt gives you **Diamond Rush**, adding three diamonds for eight seconds. The pickups alternate every ten seconds from the first ghost until the tunnel opens. After that, only Invisibility appears. Watch the timers and get clear before invisibility ends. Otherwise contact ends the run with a ghost laugh. Use the speaker to mute and the three dots, P or Escape to pause.

Watch the final five seconds, retry the same seed, or share a challenge from results. Try `/games/escape-your-past/?v=4&seed=12345`. A shared target adds `t` for completed ticks and `n` for diamonds. Scores are unverified. Classic v1–v3 links keep the seed and skip score comparisons. Ghosts and replays stay in memory. The browser saves your player, sound preference and best scores. The image includes your emoji. Your username stays on this device. Reset records affects only this game's current rules.

## Perfect Cut

Draw one line through a shape to split its area as evenly as possible. Press outside the shape and release beyond the other edge. A 50/50 split earns 100 points. Misses cost nothing. Keyboard players can focus the board, aim with the arrow keys and press Enter.

**Daily five** gives everyone the same five shapes each UTC day. Try to score 500. **Practice** lets you browse 30 shapes and immediately retry a single cut. The game stores best scores and sound preferences on this device. Use the trophy to view or clear records.

Share the final result as a PNG or send a challenge link for the same shapes. Try `/games/perfect-cut/?v=1&mode=five&seed=12345`. An optional `score` is an unverified target. See the [Perfect Cut brief](perfect_cut.md) for details.

## One Move

Fire one marble to reach the hit goal. Drag in any direction and release, or tap to shoot. The white dots show the launch path. Gold dots estimate the first bounce off a wall or the ceiling. Keyboard players can focus the board, aim with ← or →, hold Shift for 10° steps and press Space or Enter. Use the face button to pick one of eight looks. Every ball has the same radius.

Each domino and gold star scores once. A star kicks nearby pieces with a little variation. Keep hits within 0.8 seconds to build a combo. The round ends when the pieces settle, every target scores or nine seconds of game time pass. Retry keeps your angle.

Clear the current level to unlock the next one. Tap the level name to replay unlocked levels. **Skip** copies a game link and opens an invitation. Choose to share or continue without sharing. Skipped levels stay marked until you clear them. Progress, best scores and your face stay on this device.

**Challenge a friend** sends the level, star impulse seed and an unverified score. Try `/games/one-move/?v=2&board=1&score=500&seed=0`. Locked levels still require a clear or skip on earlier boards. See the [One Move brief](one_move.md).

## Fake Expert

A text-based party game for 4–8 friends. Create a private room, invite friends by code or link, and ready up. One player is randomly assigned the Fake Expert role for the match. Each writing round gives the fake a related alternative to the group's topic. Everyone sees live clues and the completed writing history.

The host chooses 1, 3 or 5 rounds and free clues, guided questions or drawing. In Drawing mode each player sketches with a pen, eraser or geometric shapes. The room sees the current drawing live. Sketches exist only in memory during the clue phase. In all three modes, players take turns in join order. Each gets a fresh 60 seconds. Locking a clue, timing out or leaving passes the turn to the next active player. The room begins voting after the final turn.

After clues, every active player must lock an elimination vote. If there’s a tie for the lead, everyone in the room, including eliminated spectators, must lock a fresh vote for one of the tied players. Self-votes stay forbidden. A second tie goes to a random draw among the runoff leaders. Catching the Fake Expert ends the game immediately. The fake wins by surviving all chosen rounds or reaching the final two active players, including when someone leaves.

An escaping Fake Expert earns 100 points and every Real Expert earns zero. If caught, each Real Expert who voted for the fake on the decisive ballot earns 100. The separate left-hand leaderboard tracks session totals. Between games the host can end the session or continue with the same mode and round count. Continuing restores returning players and randomly assigns a different Fake Expert.

## Run locally

The [character and animation guide](Fake_Expert_Indian_Memes_Characters_and_Animations.md) defines the visual style. Pick any of thirteen characters when joining. Caption language and sound preferences persist on this device. Click one of the five uploaded characters to hear its signature clip. During clues and voting, use Room reaction to play a clip for everyone. The room hears a buzzer when a player's 60-second clue turn expires. Each elimination plays the Among Us role reveal. The Sound control mutes playback on your device.

With GNU Make, Node.js 22.13 or newer and npm installed, run the following from the repository root.

```sh
make run
```

This installs dependencies when needed, builds the clients and starts both Workers at [the local hub](http://127.0.0.1:5184). Press Ctrl+C to stop it. To choose another port, run `make run PORT=5190`.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependencies. |
| `npm run dev` | Build the client and start the local Wrangler server with WebSockets and SQLite-backed rooms. Open the printed address. |
| `npm test` | Run rule and phase progression tests with Node’s test runner. |
| `npm run build` | Type-check, build the hub and individual entries in `dist/`, then build standalone Fake Expert in `dist-legacy/`. |
| `npm run preview` | Serve the existing build with both Workers locally. |
| `npm run test:integration` | After building, run browser scenarios against an isolated local Wrangler instance. |

For browser tests, set `CHROMIUM_PATH` to a local Chromium executable or install Playwright's headless browser once with `npx --no-install playwright-core install --only-shell chromium`. The tests also detect Brave installed through Snap. They use port 17983 by default. Override with `HUB_TEST_PORT`.

### Adding a game

Add the client under `src/games/<slug>/` and a Vite entry at `games/<slug>/index.html`. Register the path, illustration, player count, hook and instructions in [the catalogue](src/hub/catalogue.ts). Vite builds the listed pages. Keep game engines local to the entry that uses them.

Include **How to play** in the game itself. Cover the objective, first move, input options and end condition. On mobile provide a visible How to play button opening a named dialog with step-by-step instructions. The browser suite checks every catalogue entry. A solo game needs no Worker binding. For a server-backed game, add its explicit route, service binding and tests in both environments.

**Roughhouse** has a [local 3D obstacle course](services/roughhouse/README.md). After the root install, run `npm ci --prefix services/roughhouse` once, then `npm run roughhouse`. The [build plan](docs/roughhouse/README.md) tracks the next playable features. The local test has its own Node process and stays outside the public catalogue.

### Fake Expert rooms

Leaving or disconnecting frees a seat when the server detects the disconnect. New players may join an ongoing game by code. If the fake leaves, a random remaining active player privately receives the same fake topic. If no active player remains, the next active entrant takes that role. Ballots targeting a departed player reopen. A runoff returns to a regular ballot if fewer than two candidates remain.

Rejoin the same unexpired room from the same browser profile to recover your score if a seat is available. The browser stores a room-specific recovery key and score in site storage. The server verifies the key and restores its recorded score. Clearing this site's stored player data starts a new identity at zero. A returning eliminated player spectates until the next game.

For a local multiplayer walkthrough, paste the invite in a new tab and enter a different nickname. Each tab keeps its own seat through refresh. Choose “Rejoin a saved player” to move an existing seat to that tab. Invite links use the running server's address, so a localhost link works only on that computer. Rebuild after editing the client. Rooms expire after 30 minutes in the lobby, one hour in play, or 15 minutes after match end.

The Worker deals private topics from [pairs.ts](worker/content/pairs.ts). Guided mode draws one shared prompt from the pair’s theme in [questions.ts](worker/content/questions.ts). Pairs and prompts stay unique within a match. Append new pairs at the end because saved rooms store their positions. Check that every prompt in the theme works for both topics without naming either one.

## GitHub Actions deployments

| Event | Checks | Deployment after checks pass |
| --- | --- | --- |
| Push to `develop` | Unit tests, TypeScript, both Vite builds and browser tests | Deploys `fake-expert-development`, then `playroom-development`, then opens or links the release pull request |
| Pull request targeting `develop` or `main` | Same checks | None |
| Merge or push to `main` | Same checks on the resulting commit | Deploys `fake-expert` followed by `playroom` |

During migration the previous Worker still serves the standalone game. Root invitations such as `/?room=ABC234` also work on the hub. Cookies and saved identities stay on their original host. Keep active rooms on the address where they began. Validate Free account capacity and development routing before production cutover.

### Find deployment logs

In **Cloudflare → Workers & Pages**, select the Worker and open [Deployments](https://developers.cloudflare.com/workers/versions-and-deployments/). Each CI deployment message includes its branch, short commit ID and the GitHub Actions run attempt URL. Open that URL for the complete build, test and Wrangler output. For failures before deployment, go directly to **GitHub → Actions → CI/CD**.

For runtime errors, open the Worker's [Observability](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) tab. Both Workers disable automatic invocation logs because WebSocket URLs can include private seat keys. Keep those URLs and private game state out of custom logs.

### One-time setup

1. In Cloudflare, open the Free account containing `fake-expert` and copy its **Account ID**. If `fake-expert-development` does not exist yet, create a Worker with that exact name using the dashboard's Hello World starter. An account member with the **Workers Admin** role at the Workers product scope can create it. [Cloudflare Workers roles](https://developers.cloudflare.com/workers/authorization/workers/)
2. If the deployment token uses **Specified Workers → Editor**, have an admin provision `playroom-development` and `playroom` in the same account and include both hubs and both Fake Expert Workers in its scope. A token with permission to create Workers can deploy to the new names directly. Verify binding permissions in development before release. [Cloudflare account API tokens](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/)
3. In GitHub, open **Settings → Secrets and variables → Actions** and add two repository secrets. Set `CLOUDFLARE_ACCOUNT_ID` to the account ID and `CLOUDFLARE_API_TOKEN` to the token value.
4. In GitHub, open **Settings → Actions → General → Workflow permissions**, enable **Allow GitHub Actions to create and approve pull requests**, and save. The release job uses the built-in token to open the PR. [GitHub workflow permissions](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#preventing-github-actions-from-creating-or-approving-pull-requests)
5. For the first release, put the workflow and Wrangler configuration on `develop` and publish the branch with `git push -u origin develop`. The **CI/CD** run prints the development URL in the deploy step and links the release PR in the run summary. If a run already failed with “No access to the specified resource,” correct the account ID and token scope, then open that run in **Actions** and select **Re-run failed jobs**.

For each release, push changes to `develop`, then open its deployed URL and playtest a private room. Development has its own room storage. Later pushes update the open release PR. If GitHub shows **Approve workflows to run** on the PR, a collaborator with write access can start its checks there. Once testing passes, merge the PR to release. [GitHub workflow triggers](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow)

If you want GitHub to enforce this review path, configure a rule for `main` requiring a pull request and the **Test and build** status check.
