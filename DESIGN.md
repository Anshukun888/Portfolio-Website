# Design

**Idea:** the same blocks can become a website or a chart. Those are the two things Anshu sells, and both get equal weight everywhere: words, pictures, order and space.

## Colour

| Token | Hex | Use |
|---|---|---|
| `--marigold` | `#FFC629` | Hero background and phone menu. Later only as a small accent |
| `--ink` | `#142B4D` | Text, main buttons, 3D bars, contact background |
| `--rhodo` | `#C2183F` | The one thing that matters in a view: peak bar, button in the 3D website, current slide, last step, form errors |
| `--white` | `#FFFFFF` | Page background |
| `--mist` | `#EDF2F8` | Quiet panels: slides, process, awards |
| `--slate` | `#4A5D7A` | Secondary text on white or mist |

On marigold, `--rhodo` is for shapes only, never text. Never put `--rhodo` on ink: the contrast is too low, which is why the form sits on a white panel. `--line` (`#C6D1E0`) is for thin dividers.

## Type

Funnel Display for headings and large facts, Funnel Sans for everything else. Both are variable fonts in `assets/fonts/`.

- h1 `clamp(2.75rem, 6.5vw, 6rem)`, limited by screen height so the buttons stay on the first screen
- h2 `clamp(2.1rem, 4.4vw, 3.75rem)`, h3 1.375rem, body 17.5px, smallest text 16px
- Text lines stay under 62 characters. Numbers use tabular figures

## Layout

- Left aligned on 12 columns, 84rem wide, `--gutter` at the sides, `--section` between sections
- Square shapes, like the cubes: 4px corners on controls, 6px on large panels. No shadows on the page
- Each section has its own layout: services run off both sides of the screen, the process stacks up, work is a slider, awards are one row
- Breakpoints: 1023, 899 (hero stacks), 767 (phone), 420, 374

## Motion

- The hero plays once: cloud, website, chart. Then it stops
- Slides turn with the scroll position. Phones get no rotation
- Everything else moves only as an answer to the visitor
- `prefers-reduced-motion`: no animation, and the shapes switch at once

## 3D scene (`js/hero.js`)

- On the chart one cube is 25 orders (50 on phones, which get half the cubes). The counts are in `data/orders.json`
- One `InstancedMesh`. It draws only while something moves, and never off screen or in a hidden tab
- Without WebGL or JavaScript, `assets/hero-still.webp` shows both shapes. Render it again if the scene changes
- Rows get lighter from back to front, so the states stay apart

## Words

Plain first person. The benefit comes first and the tool second. No prices. No claims that are not true: these are own and college projects, never "client projects", and Olist and BMW say that the data is public.

Do not use: gradient text, glass cards, small capital labels above headings, skill bars, emoji as icons, typing effects, the same fade-up on every section.
