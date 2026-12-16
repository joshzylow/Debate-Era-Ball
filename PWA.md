# Debate Era Ball — PWA / PWABuilder APK notes

One app, entry point `index.html` (single-player). Online is reachable from
inside the app via the existing eyeball link to `online.html`, and both pages
are precached by the service worker. Scope `./` covers the whole
`/Debate-Era-Ball/` GitHub Pages path, so navigation between the two pages
stays inside the installed app / TWA.

## Files

- `manifest.json` — name "Debate Era Ball", short_name "Era Ball",
  `start_url: ./index.html`, `scope: ./`, `display: standalone`,
  theme `#5f2f9e` (game primary purple), background `#2a1d3d`.
  Relative URLs so it works under the GitHub Pages subpath.
- `sw.js` — network-first, cache fallback, versioned cache (`era-ball-v1`;
  bump `CACHE_VERSION` to force-refresh). Same-origin GETs only: Firebase
  traffic for online rooms/scoreboard always goes to the network. Offline
  navigation falls back to cached `index.html`.
- `icon-192.png`, `icon-512.png` (purpose `any`),
  `icon-maskable-512.png` (purpose `maskable`, motif inside the safe zone),
  `apple-touch-icon.png` (180×180, for iOS home screen).

## Snippet to add to index.html (and online.html)

In `<head>`:

```html
<link rel="manifest" href="manifest.json">
<meta name="theme-color" content="#5f2f9e">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Era Ball">
```

Before `</body>` (register once; safe on both pages, same scope):

```html
<script>
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
</script>
```

Note: binary PNGs cannot be pushed with the github push-files tool
(not UTF-8) — upload `icon-192.png`, `icon-512.png`,
`icon-maskable-512.png`, `apple-touch-icon.png` via the GitHub web UI
(Add file → Upload files) into the repo root, as was done for Grove.
`manifest.json`, `sw.js` and this file push normally.

## PWABuilder steps

1. Push the files above + the head/body snippet, wait for GitHub Pages.
2. Go to https://www.pwabuilder.com and enter
   `https://joshzylow.github.io/Debate-Era-Ball/`
3. Confirm the report detects the manifest, service worker and icons
   (installable). Fix anything it flags before packaging.
4. "Package for stores" → Android → generate. Keep the default
   Trusted Web Activity (TWA) options; set app name "Debate Era Ball",
   package ID e.g. `io.github.joshzylow.debateeraball` (must be unique,
   lowercase; cannot change after Play submission).
5. Download the package. It contains the `.aab` (Play Store), a test
   `.apk`, signing key info, and `assetlinks.json`.

## TWA / signing notes

- **Signing key:** PWABuilder generates one if you don't supply your own.
  Back it up (keystore + passwords) somewhere safe — losing it means you
  can never update the Play listing under the same identity. If Play App
  Signing is used, the upload key can be reset via Google, but keep it anyway.
- **assetlinks.json:** for the TWA to open full-screen without a browser
  URL bar, Digital Asset Links must verify. Host the generated
  `assetlinks.json` at `https://joshzylow.github.io/.well-known/assetlinks.json`
  — note that is the **root** of the `joshzylow.github.io` user site, not
  inside the Debate-Era-Ball repo. That means a separate `joshzylow.github.io`
  repo (or adding `.well-known/assetlinks.json` there if it exists).
  Without it the app still works but shows a Chrome URL bar.
  The fingerprint in assetlinks must match the key that signs the
  installed APK/AAB (Play App Signing fingerprint if distributed via Play).
- **Updates:** TWA loads the live site, so pushing to GitHub Pages updates
  the app content immediately; only repackage for icon/name/package changes.
  The network-first service worker means players get new builds on next
  launch with connectivity; bump `CACHE_VERSION` in `sw.js` if a stale
  cache ever needs forcing out.
- Online rooms need connectivity (Firebase) regardless; single-player
  works offline from cache after first load.
