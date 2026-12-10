**Live: https://hubarahman2001-lab.github.io/hand-face-filter/**

# Hand Filters

Two effects that live between your hands: **Red Thread** and **Frame Window**. Pick one on the first screen; the swap pill at the top switches between them.

## Red Thread

A circle of red thread hangs between your hands, and you control time with them. Open the page, allow the camera, tap Begin and hold both hands up.

- Move your hands apart or together to change the size of the circle.
- Raise your right hand higher than your left to speed time up; lower it to rewind. The dial at the bottom shows the speed.
- Close a fist to freeze time.
- The pill at the top switches the thread colour (Vermilion, Gold, Ice, Violet). A low hum follows the speed of time.

With one hand, the circle follows it and the height of the hand sets the time. With no camera, the mouse works: move for the circle, hold the button to freeze.

## Frame Window

Make an L with each hand, one low on the left and one high on the right. A frame opens between them with an animated look inside: Cartoon face (its eyes follow your finger), Comic dots, Pixel, Neon or Glitch. The pill at the top changes the look. With no camera, drag a box with the mouse.

This repo is the home for hand and face camera filters. Hand tracking uses MediaPipe Hands, loaded from a public CDN. Your camera picture never leaves your device.

## Copyright

© 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. See LICENSE.

## Fonts
Fonts are bundled in `fonts/` (free, SIL Open Font Licence), so the app makes no outside font requests.

## Design resources used
Built and restyled from the shared tool book (claude-shared TOOLS.md and inspiration/): the motion rulebook (ease-out `cubic-bezier(.32,.72,0,1)` where animated, press scale 0.97, never animate from scale 0, reduced motion respected), self-hosted fonts instead of Google Fonts, hand-drawn SVG icons instead of emoji, and the house rules in RULEBOOK.md (own look per app, 44px tap targets, visible focus rings).
