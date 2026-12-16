# anshukunwar.com.np

The website of Anshu Kunwar. I build websites and web apps, and I turn business data into dashboards.

Plain HTML, CSS and JavaScript. There is no build step: GitHub Pages serves this folder as it is.

## Preview

```
python -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` with a double-click does not work, because browsers do not load modules from a file.

## Where things are

| Path | What |
|---|---|
| `index.html` | All text, the Work list and the project details |
| `js/projects.js` | The five projects on the laptop: name, ticket, text, link |
| `css/site.css` | All styles |
| `js/main.js` | Menu, project details, Work filter, contact form |
| `js/dive.js` | The dive into the laptop, the videos and their buttons |
| `js/laptop.js` | The 3D laptop |
| `js/work.js` | The 3D slider in My work |
| `js/film.js` | The recording of the LeakGuard home page |
| `js/motion.js` | 3D movement while scrolling |
| `js/cubes.js` | The 3D cubes in Services |
| `data/orders.json` | Numbers for the 3D chart |
| `assets/` | Pictures and fonts. `assets/screens/` has one video (1280 x 720, silent) and one picture per project, and `leakguard-landing` for Services |
| `vendor/` | Three.js 0.185 |
| `DESIGN.md` | Colours, type and rules |

## Contact form

Messages go through [Web3Forms](https://web3forms.com). The access key is in `index.html`, in the field `access_key`. It is meant to be public.
