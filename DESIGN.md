# Design

**Idea:** Anshu stands in a burgundy studio with a laptop, and their name is huge behind. Further down, the same blocks become a website or a chart: the two services, with equal weight everywhere.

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

- The name "ANSHU" is Funnel Display 800, almost the full width. The handwriting is Caveat Brush, and its font file holds only the letters of "websites, apps & data"
- h1 is `--fs` in `.hero`, limited by screen height so the buttons stay on the first screen
- h2 `clamp(2.1rem, 4.4vw, 3.75rem)`, h3 1.375rem, body 17.5px, smallest text 16px
- Text lines stay under 62 characters. Numbers use tabular figures

## Layout

- Left aligned on 12 columns, 84rem wide, `--gutter` at the sides, `--section` between sections
- Square shapes, like the cubes: 4px corners on controls, 6px on large panels. No shadows on the page
- Each section has its own layout: services run off both sides of the screen, the process stacks up, work is a slider, awards are one row
- Breakpoints: 1023, 899 upright (hero stacks: name, Anshu, words), 767 (phone), 420, 374

## Motion

- The hero opens once: tags drop, the name rises, the handwriting writes itself, the badge swings. The heading and buttons never wait for it
- The cubes in Services play once, when they come into view: cloud, website, chart. Then they stop
- Slides turn with the scroll position. Phones get no rotation
- Everything else moves only as an answer to the visitor
- `prefers-reduced-motion`: no animation, and the shapes switch at once

## Cubes in Services (`js/cubes.js`)

- On the chart one cube is 25 orders (50 on phones, which get half the cubes). The counts are in `data/orders.json`
- One `InstancedMesh`. It draws only while something moves, and never off screen or in a hidden tab
- Without WebGL or JavaScript, `assets/cubes-still.webp` shows both shapes. Render it again if the scene changes
- Rows get a little lighter from back to front, so the states stay apart

## Words

Plain first person. The benefit comes first and the tool second. No prices. No claims that are not true: these are own and college projects, never "client projects", and Olist and BMW say that the data is public.

Do not use: gradient text (the name in the hero is the one exception), glass cards, small capital labels above headings, skill bars, emoji as icons, typing effects, the same fade-up on every section.
