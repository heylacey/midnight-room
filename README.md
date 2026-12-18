# Midnight Room

A fullscreen, zero-dependency, interactive 3D interior created for Lacey Daisy. It uses the original navy-and-gold wallpaper artwork.

- **Desktop:** Move the pointer toward any edge to look around. Leave the room to return to center.
- **Mobile:** Drag the room to look around.
- **Keyboard:** Focus the room, then use arrow keys. Home or Escape recenters the view.
- The wallpaper, TV, floor, ceiling, and baseboards are separate rendered surfaces. There are no other objects or visible controls.

## Edit / redeploy

`index.html` is the Wix-friendly entry point; `room.css` controls layout and fallback; `room.js` contains the room geometry, lighting, camera behavior and procedural floor. `wallpaper.webp` is the source texture. A static GitHub Pages deployment from `main` at the repository root requires no build step.

Embed the Pages URL with a Wix Studio Embed Site element. Give the element the desired height and width; the room automatically matches the available space without scrolling.
