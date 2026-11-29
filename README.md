# Kimberly Charlotte Ambrosio — Portfolio

My personal portfolio site, hosted on GitHub Pages at
**https://kiimberlychar2004.github.io**.

I'm an Interactive Media and Game Development (IMGD) student at the Singapore Institute of
Technology, in a joint degree with DigiPen (Singapore). The site shows my game programming,
pixel art and creative production work.

## What's on the site

- **Technical** — game programming case studies:
  - *Partners in Crime* (2025): split-screen multiplayer prison escape. Project Manager & Programmer.
  - *Runeweaver* (2025–2026): top-down spellcasting dungeon crawler on a custom C++ engine. Collision Lead & Programmer.
  - *Catnapped* (2024): Wild West platformer, my first game, written in C. Programmer, Artist & Designer.
  - *Bilbao Room* (2026, in progress): a walkable first-person rebuild of my exchange-student room in Bilbao, made in Unity and playable in the browser.
- **Creative** — short-form videos and publicity work for my dance club.
- **Experience** and **Contact**.

## Project structure

```
index.html            The whole portfolio: one page with inline CSS and JS
assets/               Images, GIF animations and videos used by the page
bilbao-room/
  index.html          Unity WebGL page template for the Bilbao Room
  Build/              Unity WebGL build output (loader, framework, wasm, data)
.nojekyll             Tells GitHub Pages to serve files as-is (no Jekyll)
```

There's no build step or dependencies. The site is plain HTML, CSS and JavaScript.

## Running locally

Open `index.html` in a browser for the main page. The Bilbao Room needs a local web server,
because Unity WebGL builds don't load from `file://`:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Bilbao Room

- The portfolio only loads the 3D room when someone clicks its cover, so visitors who don't
  play it skip the ~12 MB download.
- It's desktop only (WASD + mouse). Phones get a short message instead.
- Add `?fps` to the URL (`/bilbao-room/?fps`) to show a hidden FPS counter.
- To update it, rebuild from Unity for WebGL and replace the files in `bilbao-room/Build/`.

## Deployment

Pushing to `main` publishes the site through GitHub Pages.
