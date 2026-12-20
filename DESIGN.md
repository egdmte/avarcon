# Drawing rules

Avarcon is drawn by several hands. These rules keep it one set. `npm run check` tests the ones marked ✓.

## Frame

- Every icon sits on a 32 × 32 frame. ✓
- Keep 2 px clear on every side, measured from the outer edge of the stroke. The center of a 2 px line can run from 3 to 29. ✓
- Center the drawing by eye, as a group. Use the space: most icons reach the margin in at least one direction.
- If art should look cropped, like the two monitors in `pc-connection`, let the frame clip it.

## Lines

- 2 px strokes with round caps and round joins. ✓
- Only `currentColor`, so an icon takes the color of the text around it. ✓
- Corners are soft curves. Avoid hard points.
- Use solid fills only for small details such as dots, and for `-filled` icons. A filled icon keeps its 2 px stroke, so it is as large as its outline version.
- Check every icon at 16 px. If a detail closes up there, remove it.

## Variations

- Start from the current drawing of the base icon, so hand edits carry over.
- Put the mark inside the shape when there is room (`folder-add`). Otherwise put it beside or on a corner, and leave a gap (`user-add`, `mail-add`).
- Leave about 2 px between a mark and the lines around it.
- `-off` uses one slash from corner to corner, with a gap in every line it crosses. Most run from the top left to the bottom right.

| Ending | Mark |
| --- | --- |
| `-add`, `-remove` | plus, minus |
| `-check`, `-warning` | check, exclamation mark |
| `-off` | slash |
| `-lock`, `-search` | padlock, magnifier |
| `-filled` | solid shape |

## Names and search words

- Lowercase words joined by hyphens, without Turkish letters: `turkish-coffee`, `nazar-boncugu`. ✓
- Write words out: `warning`, not `warn`.
- Look for an existing icon of the same thing before drawing a new one. Near-copies are reported. ✓
- Every icon has a line in [`site/tags.txt`](site/tags.txt) with English and Turkish search words. ✓
- The icon counts in both READMEs and `package.json` match the folder. ✓

## Workflow

Figma is the master copy. Edit the drawing there and let [Avarcon Bridge](bridge/README.md) write the SVG file, because the next sync replaces changes made to the file itself.
