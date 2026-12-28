# PlayRoom search guide

PlayRoom’s public address is [playroom.gamingworld.workers.dev](https://playroom.gamingworld.workers.dev/). The hub and each game have a dedicated URL that works without a room code or challenge seed.

## What the audit found

Claude SEO 3.0.0 checked the raw HTML captured from the live site on 16 December 2026 and the rebuilt pages on 17 December. All five live pages returned HTTP 200. Their HTML depended on JavaScript for headings and links. The live sitemap returned HTTP 404. The rebuilt site includes the catalogue, rules and links in HTML, with the same React components used during play.

| Page | Findings on the saved live HTML | Findings on the new build | Search intent |
| --- | ---: | ---: | --- |
| PlayRoom | 5 | 0 | PlayRoom Gaming World, free browser games, web games no download, games to play with friends online |
| Escape Your Past | 4 | 0 | Ghost arcade survival game, dodge your past self |
| Fake Expert | 4 | 0 | Imposter game online, multiplayer imposter word game, bluffing party game, social deduction game |
| Perfect Cut | 4 | 0 | Cut in half game, perfect split game, daily 50/50 puzzle |
| One Move | 4 | 0 | Domino chain reaction game, one-shot physics puzzle |

These are automated on-page findings. Google indexing, keyword positions, real-user performance and traffic need separate measurement. Page titles push the PlayRoom Gaming World name to stand apart from other sites called PlayRoom, while the short PlayRoom name stays in structured data and display. Keep each game’s own terms in page titles, and use a search synonym such as “imposter” naturally once in the title, description and guide. Never add keyword lists, competitor lists, or hack/cheat/mod/unblocked wording.

## Publish and verify with Google

1. In [Google Search Console](https://search.google.com/search-console), add or open the [URL-prefix property](https://support.google.com/webmasters/answer/34592?hl=en) for `https://playroom.gamingworld.workers.dev/`. Use the production address including HTTPS.
2. Choose [HTML file verification](https://support.google.com/webmasters/answer/9008080?hl=en). Keep the [original Google file](../google9a0ef45dcfb4f0a1.html) in the repository root, including after verification. The hub build publishes it unchanged. This method needs no GitHub variable or manual Cloudflare upload.
3. Push the changes, including the Google file, to `develop` for testing. Merge the release into `main` to deploy to production. The development pages and standalone Fake Expert build are marked `noindex`.
4. After production deployment, open the [verification URL](https://playroom.gamingworld.workers.dev/google9a0ef45dcfb4f0a1.html) in a private window. Check that it shows only `google-site-verification: google9a0ef45dcfb4f0a1.html`. Click **Verify** in Search Console, then [submit the sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) under **Sitemaps** using [sitemap.xml](https://playroom.gamingworld.workers.dev/sitemap.xml).
5. Use **URL inspection** to test the live homepage and one game. Check the rendered content and canonical URL, then request indexing. Under **Performance → Search results**, compare clicks, impressions and click-through rate by page and query. Review PlayRoom searches separately from searches for individual game types.

As of 26 December 2026 the homepage is indexed. The four game pages were discovered from the sitemap but not yet crawled, so after a title or copy deploy, request indexing once for each changed page and re-check **Pages** weekly for the Discovered → Crawled → Indexed transition. Remove any mistakenly submitted sitemap variant (for example `/sitemaps.xml`) from the Sitemaps report.

The optional **HTML tag** method uses the GitHub Actions repository variable `GOOGLE_SITE_VERIFICATION`. Only set it when using that separate method. Its value is the tag’s `content` value without quotes.

## Google Tag Manager

The [shared Vite build](../vite.config.ts) inserts `GTM-NJ894ZQ5` once at the start of each page’s `<head>`, including the standalone Fake Expert build. New catalogue pages inherit the tag. Keep individual game templates free of duplicate snippets.

The same container runs on local, development and production pages. To measure only production traffic, restrict the relevant triggers to the hostname `playroom.gamingworld.workers.dev`. Keep room codes, player names and private game data out of analytics. After deployment, use [Tag Manager Preview](https://support.google.com/tagmanager/answer/6107056?hl=en) to check which tags fire on the homepage and game links.

## Advertising and consent

The Privacy Policy, Terms & Conditions, About Us and Contact Us pages are prerendered at `/privacy-policy/`, `/terms/`, `/about/` and `/contact/`, and every page links to them in the site footer with a **Cookie settings** button that reopens the consent choices. The sitemap stays scoped to the home page and games; legal pages are discovered through those footer links.

Consent Mode v2 defaults are emitted inline in `<head>` before Google Tag Manager (see `vite.config.ts`) and deny `ad_storage`, `analytics_storage`, `ad_user_data` and `ad_personalization` unless a stored choice grants them. The banner (`src/ConsentBanner.tsx`) offers Accept all, Reject non-essential and per-category choices, stores the choice in local storage, and pushes `consent update` signals through `gtag`. Configure consent conditions on the tags inside GTM so they respect these signals.

No advertising script loads yet. After Google AdSense approves an account for this site:

1. Set `ADSENSE_CLIENT_ID` in `../src/site-config.ts` to the issued `ca-pub-…` publisher ID. `src/ads.ts` then loads `adsbygoogle.js` once per page (auto ads; no manual units are placed inside games).
2. Create a Funding Choices consent message for EEA/UK visitors in the AdSense console and paste its script URL into `FUNDING_CHOICES_SRC` in the same file. Funding Choices is Google's certified CMP for personalised ads in those regions; the built-in banner remains the fallback elsewhere.
3. Add `public/ads.txt` declaring the seller, for example `google.com, pub-0000000000000000, DIRECT, f96ac5dc8eb58863f5` with the real publisher ID.
4. Deploy, confirm each page shows the footer legal links and that the cookie banner appears only before a choice is stored, then submit the site in AdSense for review.

## Check changes locally

Run `npm run build` followed by `npm run seo:check`. The optional command runs the installed [Claude SEO plugin](https://github.com/AgriciDaniel/claude-seo) on the built HTML without sending data to a keyword provider. It reports findings and fails for high or critical issues. The local command omits HTTP response checks. Use `npm run test:integration` after the build to test actual HTTP responses, the sitemap, social images and navigation with JavaScript disabled.

The plugin and its browser run separately from PlayRoom. A fresh Codex installation can use the following commands from the plugin repository’s installation guide. Set `CLAUDE_PLUGIN_ROOT` to the installed plugin folder if it differs from the standard Codex cache.

```sh
codex plugin marketplace add AgriciDaniel/claude-seo
codex plugin add claude-seo@agricidaniel-claude-seo
export CLAUDE_PLUGIN_ROOT="$HOME/.codex/plugins/cache/agricidaniel-claude-seo/claude-seo/3.0.0"
"$CLAUDE_PLUGIN_ROOT/scripts/claude-seo" setup
"$CLAUDE_PLUGIN_ROOT/scripts/claude-seo" doctor --json
```

## Add a game

- Give the new entry a distinct title, description, hook, instructions and cover illustration in [the catalogue](../src/hub/catalogue.ts). Follow an existing game’s HTML template. Keep the two page placeholders for Vite.
- Link the game’s instructions in [the page renderer](../src/hub/search.tsx) so the game and initial HTML use the same rules. Check the player count and play mode in its structured data.
- Run `npm run seo:cards` with a local Chromium installation and commit the resulting preview in `public/share/`. The generator uses local artwork and fonts. Set `CHROMIUM_PATH` if Chromium is outside Playwright’s cache and the Brave Snap path.
- The build generates the sitemap and game list from the catalogue. A game’s canonical link always points to the clean game URL. Never include invites, session data, scores or private room state in the sitemap.
