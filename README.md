# Lantern Lens

A 3D shadow puzzle for [Games to Procrastinate To](https://procrastinate.games/).

## Play

Open the standalone HTML in a WebGL 2 browser. If your browser restricts local HTML, serve the build with a static HTTP server. The game makes no runtime requests outside its own origin.

Choose a sculpture by tapping it or its number. Turn left or right in 90° steps. The Side button toggles the face presented to the lantern. A horizontal or vertical swipe on the sculpture does the same. With a keyboard, use 1–3, the left and right arrows, and the up arrow. Press Z for Undo, H for Hint, M for sound or Escape for a pause. A hint selects the relevant sculpture and lights the recommended button.

Your shadow should cover the entire stitched shape. The dark area fits, stripes show missing coverage, and red shows overspill. A coloured outline marks the selected sculpture. Each lens has its own fixed offset and zoom.

The two-minute countdown begins with your first turn. Each picture earns 100 points. Solve all six to add the remaining whole seconds to your score. Menus and transitions pause the countdown. Best score, language and sound use the local keys `pg:lantern-lens:best`, `pg:lantern-lens:locale` and `pg:lantern-lens:sound`. With storage blocked, these settings last only for the current page.

## Develop

Use Node.js 22.12+ and installed Chromium or Google Chrome. Set CHROME_BIN if Chrome is outside the standard Linux paths.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The Vite build inlines the complete game in dist/index.html. To repeat the browser test against the static build, set GAME_URL to its local URL. With GAME_URL unset the same test starts a temporary Vite development server. Test output includes exhaustive pose counts and minimum moves per picture. See docs/tech.md and docs/STATE.md for the architecture and release notes.

## Credits

The workshop, props, geometric profiles, inlaid details, UI icons, textures and mechanical sound effects were authored for Lantern Lens. There is no music. The project adapts the OpusGameLabs Game Creator threejs-3d starter and template event bus at revision `53676bd2a524989745ce7cbd4128c17e8a20dd3d`. Three.js uses the MIT licence. Alegreya and Nunito are bundled via Fontsource under the SIL Open Font License. See [third-party notices](public/NOTICES.txt) for both upstream Game Creator notices (MIT and ISC), Three.js and both font licences. The build copies these notices to dist/NOTICES.txt and embeds the same text in the standalone HTML.

[Play Lantern Lens](https://lantern-lens.procrastinate.games/)
