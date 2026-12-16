# Avarcon Bridge

The bridge keeps Figma, the SVG files and a preview page in step, all on this computer.

1. Run `start.cmd`. The preview opens at http://localhost:4827/.
2. In the Figma desktop app, open the Avarcon file. The first time only: **Plugins > Development > Import plugin from manifest** and choose `figma-plugin/manifest.json`.
3. Run **Plugins > Development > Avarcon Bridge** and leave its small window open.

Only the page named in `bridge/server.mjs` (`Page 1`) is synced, so an Archive page is safe to open. Edits there reach the preview and `icons/` about half a second after you stop.

## How icons are found
- A frame or component up to 64px is one icon.
- Loose shapes that touch or nearly touch are joined into one icon.
- A real layer name wins. Otherwise the name comes from `bridge/names.json`, where `null` means "ignore this".
- If an icon disappears from Figma, its file in `icons/` is deleted too.

## Commands
`node bridge/cli.mjs` lists them: status, list, selection, sync, place, png, run.

## Safety
The server only accepts connections from this computer. Commands need the token in `bridge/.token`, which Git ignores. `run` executes any Figma plugin code it is given, so keep that token private.
