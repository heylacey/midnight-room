# Midnight Room

A fullscreen, zero-dependency, interactive 3D interior created for Lacey Daisy. It uses Royal Damask, an ornate navy and antique-gold floral wallpaper.

- **Desktop:** Move the pointer toward any edge to look around. Leave the room to return to center.
- **Mobile:** Drag the room to look around.
- **Keyboard:** Focus the room, then use arrow keys. Home or Escape recenters the view.
- The wallpaper, TV, floor, ceiling, and baseboards are separate rendered surfaces. Warm micro fairy lights drape around the whole ceiling perimeter, with soft amber wall and ceiling glow. The ceiling has an understated satin midnight-blue finish and a single antique-gold perimeter trim. The custom framed Wonderland portrait is centered in the wall space to the TV’s left. The supplied antique walnut four-shelf display cabinet stands square against the back wall on the right side of the TV, with empty shelves ready for future decor. The floor lamp is grounded in the left rear corner, with equivalent lit and unlit sprites and localized warm illumination. Click or tap its shade to switch it on or off, and click or tap the framed artwork for a full-page detail view. Invisible focusable buttons follow the perspective; the detail view closes using the close button, outside click, or Escape.

## Edit / redeploy

`index.html` is the Wix-friendly entry point; `room.css` controls layout and fallback; `room.js` contains the room geometry, lighting, camera behavior and procedural floor. `royal-damask.webp` is the current wallpaper texture, sampled directly from the selected reference; `astronomers-salon.webp` and `wallpaper.webp` are earlier artwork kept for reference. `framed-wonderland.webp` is a trimmed, optimized copy of the supplied transparent framed artwork. `framed-wonderland-detail.webp` is the full-resolution detail image, and `lamp-off.webp` / `lamp-on.webp` are the supplied matching lamp states; `display-cabinet.webp` is the supplied transparent cabinet artwork. A static GitHub Pages deployment from `main` at the repository root requires no build step.

Embed the Pages URL with a Wix Studio Embed Site element. Give the element the desired height and width; the room automatically matches the available space without scrolling.
