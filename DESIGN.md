# Design System: rysych.com

White page, black type, one typeface. The work is the only colour.

- Files: `style.css` is the only stylesheet. `site.js` runs the films and the motion switch, `home.js` the copy-email button.
- Homepage: the portrait is the product shot; two 3D objects (lens, knob) are built from `src/home.js` with three.js and esbuild into `device.js`. Copy reads like calm product copy; the joke is in the frame, never in the facts.
- Colour: #fff ground, #000 text, #666 secondary text, #f3f3f3 fill for buttons and picture grounds. No accent hue, rules, frames, shadows, glows or gradients.
- Type: Geist variable, self-hosted. Headings 500 with tight tracking (-0.04em), body 400. Sentence case everywhere. No mono, no uppercase labels, no small labels above headings.
- Layout: 1200px page. Text in cases sits in one centred 42rem column; pictures and films run the full page width. Space separates sections.
- Shape: pictures have a 14-24px radius, buttons are pills. Text blocks never sit in cards.
- Motion: only the product films, muted and looping, governed by the header switch and by reduced motion.
- Figures come before their label. Company results that are not Pavel's own stay marked "For context, not credit".
