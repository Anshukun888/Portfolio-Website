# Design

**Idea:** Anshu stands in a burgundy studio with a laptop, and their name is huge behind. A small scroll dives into that laptop, and the five projects play on its screen. Further down, the same blocks become a website or a chart: the two services, with equal weight everywhere.

## Colour

| Token | Hex | Use |
|---|---|---|
| `--stage-900` | `#4A0D18` | Contact section, footer, phone menu, browser theme colour |
| `--stage-700` | `#821F2D` | Main accent: active states, focus rings, highest bar, hover on main buttons, last step |
| `--wine-ink` | `#3A0A14` | Headings and text on light areas, main buttons |
| `--slate-wine` | `#6F4248` | Secondary text on white or cream |
| `--rose` | `#DAA493` | Chart bars and decoration. Never text on white |
| `--blush` | `#F0D6C6` | Text and arrows on dark burgundy, soft fills, behind the portrait |
| `--cream` | `#F8ECE4` | Quiet sections |
| `--white` | `#FFFFFF` | Page background, paper tags, badge |
| `--ink` | `#0D0F0E` | Text on the paper tags and the badge |
| `--studio` | gradient | Only behind the hero |

`--line` (`#E3CBBD`) is for thin dividers. Burgundy belongs to the hero, the contact section and small accents. The rest is white and cream, without other gradients.

On the studio background: white text on the top half, `--wine-ink` from about 65% down, and only large bold text in between. No boxes behind text.

Burgundy already looks like an error colour, so form errors always have a warning sign and clear words.

## Type

Funnel Display for headings and large facts, Funnel Sans for everything else. Both are variable fonts in `assets/fonts/`.

- The name "ANSHU" is Funnel Display 800, almost the full width. The handwriting is Caveat Brush, and its font file holds only the letters of "websites, apps & analytics"
- h1 is `--fs` in `.hero`, limited by screen height so the buttons stay on the first screen
- h2 `clamp(2.1rem, 4.4vw, 3.75rem)`, h3 1.375rem, body 17.5px, smallest text 16px
- Text lines stay under 62 characters. Numbers use tabular figures

## Layout

- Left aligned on 12 columns, 84rem wide, `--gutter` at the sides, `--section` between sections
- Square shapes, like the cubes: 4px corners on controls, 6px on large panels. No shadows on the page
- Each section has its own layout: services run off both sides of the screen, the process stacks up, work is a half circle of pictures, awards are one row
- Breakpoints: 1023, 899 upright (hero stacks: name, Anshu, words), 767 (phone), 420, 374

## Motion

- The hero opens once: tags drop, the name rises, the handwriting writes itself, the badge swings. The heading and buttons never wait for it
- The cubes in Services play once, when they come into view: cloud, website, chart. Then they stop
- The dive and the laptop are described below
- "My work" (`js/work.js`) moves to the next project every 5.5 seconds. It waits while the mouse moves over the text or buttons, with keyboard focus, and after the pause button. Without JavaScript it is a plain list
- The recording of the LeakGuard home page (`js/film.js`) loads when Services comes near and plays only while it can be seen
- `js/motion.js` ties the rest to the scroll, and each kind of thing has its own move: headings stand up, service pictures open like a lid, the step blocks fall, the portrait turns, certificates hang down, the form gets up. Everything lies flat before it is read, and nothing starts hidden
- `prefers-reduced-motion`: no animation, the laptop view comes at once, videos wait for a tap
- A reload starts at the top. The back button returns to the old place (script in the head of `index.html`)

## The dive and the project laptop (`js/dive.js`, `js/laptop.js`)

- One clock, 0 to 1.75 s, decides everything, so the dive can turn back at any moment. It starts after 6% of a screen height and goes back at the top. The page always scrolls freely: nothing blocks the wheel or a vertical swipe
- At 0.45 s the laptop in the photo is swapped for the 3D one. The 3D camera was matched to `anshu-cut-full.webp`. If that picture changes, measure `HELD` and `TONE` in `laptop.js` again
- When a video ends, the laptop turns once and the next project plays. It waits while the mouse moves over the text or the ticket, while a control has keyboard focus, and after the pause button
- Only one video plays at a time, and none off screen
- `assets/hero/studio-light.webp` is the light on the metal, worked out once. Doing that in the browser froze the page for 1.5 seconds
- Without WebGL, `assets/hero/laptop.webp` takes the place of the 3D laptop

## Cubes in Services (`js/cubes.js`)

- On the chart one cube is 25 orders (50 on phones, which get half the cubes). The counts are in `data/orders.json`
- One `InstancedMesh`. It draws only while something moves, and never off screen or in a hidden tab
- Without WebGL or JavaScript, `assets/cubes-still.webp` shows both shapes. Render it again if the scene changes
- Rows get a little lighter from back to front, so the states stay apart

## Words

Plain first person. The benefit comes first and the tool second. No prices. No claims that are not true: these are own and college projects, never "client projects", and Olist and BMW say that the data is public.

Do not use: gradient text (the name in the hero is the one exception), glass cards, small capital labels above headings, skill bars, emoji as icons, typing effects, the same fade-up on every section.
