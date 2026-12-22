# Midnight Room

A fullscreen, zero-dependency, interactive 3D interior created for Lacey Daisy. It uses Royal Damask, an ornate navy and antique-gold floral wallpaper.

- **Desktop:** Move the pointer toward any edge to look around. Leave the room to return to center.
- **Mobile:** Drag the room to look around.
- **Keyboard:** Focus the room, then use arrow keys. Home or Escape recenters the view or returns from the artwork.
- The wallpaper, TV, floor, ceiling, and baseboards are separate rendered surfaces. Warm micro fairy lights drape around the whole ceiling perimeter, with soft amber wall and ceiling glow. The ceiling has an understated satin midnight-blue finish and a single antique-gold perimeter trim. The custom framed Wonderland portrait is centered in the wall space to the TV’s left. The supplied antique walnut four-shelf display cabinet stands square against the back wall on the right side of the TV, with empty shelves ready for future decor. Click the TV to power it on and glide toward the screen while the original cobalt-and-gold 4:3 analog station ident with retro color bands and no wallpaper graphic plays. Click again (or press Escape or Home) to turn it off and glide back to the room. The VHS-style ident opens a square photographic CD insert without playing a song. Click its cover to open the contents; use the page arrows, keyboard arrows, or touch swipes to turn individual song spreads with two-sided paper animation. The TV stays in the actual room. All sixteen track titles appear in their specified order; select a title to open its art and lyrics page, then play its recording. Play all starts the first available recording and advances in playlist order. The audio plays with an illustrated holding card until its completed video is supplied. Clicking the TV or pressing Escape stops playback and returns to the room. The floor lamp is grounded in the left rear corner, with equivalent lit and unlit sprites and localized warm illumination. Click or tap its shade to switch it on or off, and click or tap the framed artwork to walk naturally toward it in the same 3D room. The camera turns, travels across the floor, and stops in front of the framed picture with the surrounding wallpaper still visible. Select the picture or nearby space again, or press Escape or Home, to return to the original room view. Invisible focusable buttons follow the perspective.

## Edit / redeploy

`index.html` is the Wix-friendly entry point; `room.css` controls layout and fallback; `room.js` contains the room geometry, lighting, camera behavior and procedural floor. The LaceyDaisy wordmark always uses a white-petaled, golden-yellow-centered daisy in place of the dot over the lowercase i in Daisy. `broadcast.js` draws the television power-on and station-ident animation onto a single canvas; that canvas also serves as the TV texture, and feeds the animation, audio-track posters, and completed music videos to the television. `royal-damask.webp` is the current wallpaper texture, sampled directly from the selected reference; `astronomers-salon.webp` and `wallpaper.webp` are earlier artwork kept for reference. `framed-wonderland.webp` is a trimmed, optimized copy of the supplied transparent framed artwork. `framed-wonderland-detail.webp` is the full-resolution image rendered in the 3D frame, and `lamp-off.webp` / `lamp-on.webp` are the supplied matching lamp states; `display-cabinet.webp` is the supplied transparent cabinet artwork. `adom-dream.webp` is an archived sprite sheet, not shown in the room. A static GitHub Pages deployment from `main` at the repository root requires no build step.

Embed the Pages URL with a Wix Studio Embed Site element. Give the element the desired height and width; the room automatically matches the available space without scrolling.



## Programming the music station

Edit `playlist.js` to determine the order of the songs. Each entry has a `title`; a media source is optional until the song or video is ready:

```js
{
  title: "Song title",
  audio: "song.mp3",
  poster: "song-poster.webp",
  artwork: "optional-booklet-art.webp",
  lyrics: "Approved lyrics",
  lyricCues: [{ at: 12.5, text: "An approved lyric line" }], // optional timed lyrics
  notes: "Approved liner notes",
  facts: [{ at: 14, duration: 12, text: "An approved behind-the-scenes fact." }],
  // After production, add: video: "song.mp4"
}
```

An audio-only track plays with an illustrated on-air card, and a finished video with its synchronized audio replaces it when a `video` is set. If the poster is omitted, the station renders a branded vinyl-record graphic and a responsive sound spectrum. Media is letterboxed only as necessary to preserve its aspect ratio. The picture on the left page becomes the inline player, while the lyric page stays visible. Play/pause or click the picture to control it; the small corner icon expands only the picture, and the exit icon or Escape returns to the booklet without restarting playback. Native fullscreen is used when allowed by the embedding site; otherwise it fills the room's iframe. Play all loops the available recordings, advances their booklet spreads, and skips any title with no media. Turning pages manually or turning the TV off stops playback. A single track returns to its resting artwork on completion. Turning on the TV plays the ident then waits on the booklet.

Switching on the TV plays `tv-star-chime.mp3`, only the soft resolving synth-chime tail of the original station sting. It omits all clicks, static, and introductory modem sounds. It uses a silent lead-in so the chime begins at 3.75 seconds, as the star sweep begins across the LaceyDaisy wordmark. The audio is started on the power gesture for browser playback permission, and stops if the television is switched off or the booklet opens. The booklet is silent until Play track or Play all unlocks and begins the selected media in a user gesture. If a browser blocks playback despite that gesture, the printed play control becomes Resume (or Retry on a media error). For Wix, keep the iframe's autoplay and fullscreen permissions enabled if the embed settings expose them.

All sixteen recordings are now linked to their MP3 files in the original booklet order. No completed music videos are linked yet. Lyrics, notes, and facts remain empty until provided or approved. Optional lyricCues use the media clock, not a separate timer: each line reveals as the corresponding timestamp arrives, and remains in sync through pause, fullscreen, or replay. When no timed cues exist, plain lyrics or the existing coming-soon note is shown. The booklet uses actual supplied artwork when present and temporary printed sleeve art built around the original photographic daisy cover otherwise. Smaller embeds paginate the track list four at a time. Artwork is `booklet-cover.webp`; the track index uses the photographed, worn daisy insert `booklet-paper-spread.webp`, with separate `booklet-paper-cream.webp` stock on the lyric spreads. The titles are real selectable text printed over the photographic artwork; they are not baked into the image. The booklet interface and page animation are in `booklet.js` and `booklet.css`.

Files placed in this repository can use relative paths. Direct HTTPS MP3 or MP4 URLs can also be entered if they allow cross-origin media access (CORS); links to a web page, streaming-service share link, or private cloud file are not direct media files. For larger music videos, use a suitable media host or Wix-hosted direct media files rather than committing huge video files into the Git repository.

Each song has a title-safe lower-left credit, visible throughout its temporary artwork and at the start and close of completed music videos. Optional `facts` entries specify a timestamp (`at`, seconds from the song's start), display length (`duration`, seconds), and text. Facts appear in a quiet upper-right broadcast panel, separate from the song credit. Only include facts that Lacey has verified or approved; future tracks may have no facts until they are written.

### Fruit of the Spirit books

The original nine-spine artwork (`virtue-books.webp`) is placed on the second shelf, using the cabinet's world-anchored texture coordinates. Click the cabinet for a closer view or select an individual spine. The selected volume is temporarily removed from both the shader and the non-WebGL shelf image; a matching CSS 3D hardback lifts from that exact screen position, rotates around its spine, and settles with its front cover facing the reader. Select the cover to hinge it open onto the title page, then turn the title page to see the placeholder spread. Return to shelf (or Escape) shuts the volume and reverses its flight before restoring its original place. The nine titles and colors live in `room.js`, the physical book markup is in `index.html`, and its 3D surfaces and reader sequence are in `virtue-reader.css` and `virtue-reader.js`. The original nine spine illustrations remain unchanged. Three photographic-style front-board texture atlases (`virtue-covers-1.webp`, `virtue-covers-2.webp`, `virtue-covers-3.webp`) match their colors, gilding, aged fabric, daisy ornaments and doll portraits; select the corresponding third of each atlas. The title and surface wear are integrated into each cover image instead of being overlaid as website text. `virtue-page-edges.webp` provides the aged, irregular paper-block texture. The hinged cover has a slim cloth-covered board edge. Reduced-motion preference is supported.
