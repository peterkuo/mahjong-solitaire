# Mahjong Solitaire

A calm, ad-free Mahjong Solitaire puzzle with large, high-contrast 3D vector tiles, six classic layouts, and guaranteed solvable deals and shuffles. Runs 100% client-side with zero backend, zero login, and full offline support.

Live site (pending publication): `https://peterkuo.github.io/mahjong-solitaire/` · Directory: [Web Apps](https://peterkuo.github.io/webApps/)

## Features

- **High-contrast 3D SVG tiles** — Crisp ivory-and-jade vector faces for all 144 classic tiles (Dots, Bamboo, Characters, Winds, Dragons, Flowers, and Seasons), with optional **corner Arabic numerals** and **Large Print** mode.
- **Six classic layouts** — Turtle (144), Lotus · 72 (large relaxed tiles ideal for phones), Pagoda (144, tall portrait layout), Pyramid (144), Fortress (144), and Bridge (144).
- **Guaranteed solvable deals & shuffles** — Reverse-construction ensures every new deal and mid-game shuffle arranges remaining tiles with a winning path.
- **Calm assistive tools** — Unlimited Undo (`Z` / `Ctrl+Z`), cycling Hint (`H`), board Zoom (`1× / 1.75×`) for comfortable mobile tapping, three table cloths (Jade, Walnut, Linen), optional synthesized ceramic sound effects, and a 5-second undo toast after replacing a game.
- **Zero ads & private** — Progress, wins, best times, and preferences stay exclusively in your browser's `localStorage`. Export or import a local JSON backup anytime inside Help (`?`).
- **Seeded sharing** — Share a specific deal (`#layout=...&seed=...`) or victory summary from Help (`?`) or the completion screen.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/mahjong-solitaire/` with a fixed title and random cache buster. URL parameters, fragments, board state, and user actions are never sent. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

Browser tabs check for a new release when opened or reloaded. Installed home-screen apps keep a separate copy; use **? → Check for updates and install** to upgrade safely without interrupting an active board.

To keep a fixed snapshot, press **Ctrl+S / ⌘S** or use **? → Download offline HTML**. The downloaded file runs offline and never auto-updates.

On iPhone and iPad, open Safari’s Share menu and choose **Add to Home Screen**. On Android Chrome, open the **⋮** menu and choose **Install** or **Add to Home screen**.

## Languages

Beta UI includes full **English** and **Traditional Chinese (`zh-TW`)** game strings inside Help (`?`), with all 18 shell languages supported. Automatic detects the browser's primary language (falling back to English if unsupported).

## Version history

Open Help (`?`) and expand **Version history** while online to open or download archived standalone releases. Each release stores its preferences separately.

## Development

Requires Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/). Check `tools/directory-names.json` (18 localized directory names are pre-filled).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
