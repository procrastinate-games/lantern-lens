# Tech stack
## Engine / runtime
Three.js, ES modules and WebGL2 with a fixed orthographic view.
## Libraries / frameworks
Three.js for meshes and rendering. Bundled OFL fonts. Web Audio for sound effects.
## Tooling
Node 22.12+ and npm, Vite, Chromium and Playwright Core. Relative asset paths, offline single HTML export.
## Project layout
src/core holds orchestrator, state, constants and bus. src/gameplay projects shapes. src/level builds the room. src/systems handles input and sound. src/ui holds menus and translations.
## Conventions
Use event bus commands, one clock, immutable authored poses and a single source of vertex data. Prefix storage with pg:lantern-lens:. Use kifrip <25287470+kifrip@users.noreply.github.com> for commits.
## Out-of-scope dependencies
No server, telemetry, runtime downloads or physics engine.
