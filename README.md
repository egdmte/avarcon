# Avarcon

**English** · [Türkçe](README.tr.md)

557 rounded line icons with a Turkish accent. You get the cart, the bell and the battery. You also get the dolmuş, the simit and the tea.

**[Browse, search and download the icons](https://egdmte.github.io/avarcon/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.svg">
  <img src="docs/overview-light.svg" alt="All 557 Avarcon icons">
</picture>

## Use an icon

Every icon is a plain SVG file in [`icons/`](icons). Copy its code into your page:

```html
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">…</svg>
```

- **Color:** icons use `currentColor`, so they follow the CSS `color` of the text around them. This works for SVG code in the page, not for files loaded with `<img>`.
- **Size:** they are drawn at 32 pixels and also hold up at 24 and 16. Change `width` and `height`.
- **Accessibility:** add `aria-hidden="true"` to an icon next to a text label. If the icon stands alone in a button, give the button an `aria-label`.

## What's inside

| Category | Icons |
| --- | ---: |
| Interface | 66 |
| Arrows | 16 |
| Layout | 17 |
| Device | 61 |
| Media | 26 |
| Files and editing | 62 |
| Communication | 42 |
| Shopping | 47 |
| Transportation | 36 |
| City | 39 |
| Government | 23 |
| Sports | 20 |
| Faces | 24 |
| Food and drink | 27 |
| Weather | 22 |
| Health | 17 |
| Development | 6 |
| Culture | 6 |

## How they are drawn

- 32 × 32 canvas with a 2 pixel margin
- 2 pixel lines with round ends and corners
- A plus adds, a check confirms and a slash turns something off, always in the same style

## Website

The website in `site/` is in English and Turkish, and so is its search. Run it with [Node.js](https://nodejs.org) 22.2 or newer; there is nothing to install:

```
npm run site
```

Then open http://localhost:4828, or http://localhost:4828/tr/ for Turkish. The text of both is in [`site/text.json`](site/text.json). Categories and search words live in [`site/tags.txt`](site/tags.txt).

## Contributing

Ideas for missing icons and better search words are welcome: [open an issue](https://github.com/egdmte/avarcon/issues). The icons are drawn in Figma and synced to this folder with [Avarcon Bridge](bridge/README.md), so please suggest changes to a drawing instead of editing its SVG file. The drawing rules are in [`DESIGN.md`](DESIGN.md).

Before a change goes in, `npm run check` tests every icon: the 32 × 32 frame, 2 px rounded strokes, `currentColor` only, artwork at least 2 px from the edge, search words for each icon, the counts in this README, and icons that look almost the same as another one. GitHub runs it on every push and pull request, and the website is only published when it passes. Pairs that look alike on purpose are listed in [`scripts/similar-ok.txt`](scripts/similar-ok.txt).

## License

[MIT](LICENSE). Use the icons anywhere, including commercial work. If you share the icon files themselves, keep the license text with them.

The website uses the [Public Sans](https://github.com/uswds/public-sans) font, which has its own [open license](site/fonts/OFL.txt).
