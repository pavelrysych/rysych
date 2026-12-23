# Design System: rysych.com

One signal travels through Pavel. The homepage is a film that the scroll plays: the shell of a vinyl figure comes off, the camera enters his eye, a winter evening of childhood, the television, the nerve, the brain, then the ears and mouth, the muscle and the hands. Every organ is a door: the camera goes in and lands in a living scene (a crowd at a wall that opens, a team at night, a crew on a rope, the desk). The desk repeats the childhood room shot for shot. It ends with the offer.

- Rule of light: outside the body it is white, still and daylit. Inside it is black and everything is live.
- Film: `src/film.js` maps scroll (in screens) to frames in `assets/film/` (`-d-` wide, `-m-` phone; phones load every second frame). Flights are frames at 1920; every rest inside a scene is a living loop (`-x` 2560 for large screens, `-d` 1920, `-m` phone), never a frozen picture. Never enlarge a picture past its own pixels: a closer view gets its own close-up. Never leave an object alone on white for more than a beat. `src/current.js` draws the arcs and the wires between chapters. Reduced motion shows one still per scene.
- It plays by itself in one take, about two minutes: `FLY` lists the flights (video, `-x`/`-d`/`-m`), everything between them moves at `PACE`. The reader's scroll always wins and the film resumes after it; the header button pauses. Nothing interrupts the film: the knob, the work and Subskim come after it. The body appears once, at the start; organs are joined by a flash of current.
- The figure is an original anatomical vinyl toy, half open. No borrowed characters or their marks.
- Files: `style.css` for every page; `device.css` and `device.js` for the homepage. `device.js` is built from `src/home.js` with three.js and esbuild.
- Colour: #fff ground, #0b0b0b text, #6b6d6f secondary, #f4f5f5 fills, #e0301e red. Red marks a fault (the lamps, the step to fix). Electric blue #2f6bff marks the current, homepage only.
- Type: Geist for everything. No Japanese characters, no decorative text.
- Pictures: `assets/film/*`, `assets/hero-3d-2000.jpg` and `assets/part-brain-*` are generated (Higgsfield); the figure is modelled on Pavel's own photograph. Each part is human, never robotic, and holds a tiny world that says what is inside. Objects sit on pure white so they join the page.
- Copy: calm product copy. The joke is in the frame, never in the facts. Every number comes from the CV or a case; the knob demo says it is made up.

Reference: Japan, Sweden and Norway mean cleanliness and restraint (one object, daylight, empty space, honest materials). They are never quoted literally: no characters, flags, motifs or folklore.
