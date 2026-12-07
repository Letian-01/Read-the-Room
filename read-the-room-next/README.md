# Read the Room (Next.js)

Next.js version of the "Read Between the Lines" artifact: three product tabs
(Read Between the Lines, Meter Coaster, Mode Switch), each with a live
three.js model.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Layout

- `app/layout.tsx`, `app/page.tsx`: shell and page
- `app/globals.css`: all of the artifact's styles, in their original order
- `components/Products.tsx`: tab bar; `#blind`, `#coaster`, `#switch` hashes still work
- `components/Blind.tsx`, `Coaster.tsx`, `ModeSwitch.tsx`: each product's markup
- `lib/scenes/*.js`: the original three.js scene code, unchanged apart from
  taking `THREE` as an argument and loading textures from `public/`
- `public/fonts`, `public/textures`: the fonts and texture sheets that were
  inlined as base64 in the artifact

`three` is pinned to 0.147.0, the version the artifact used. Strict Mode is
off because the scenes are set up once and are not written to be torn down.
