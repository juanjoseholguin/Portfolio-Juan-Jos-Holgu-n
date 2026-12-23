# Juan José Holguín's portfolio

My portfolio, in two versions: a site that opens with a jacket zipper, and a 3D track you can play.

**Live:** [holguin.vercel.app](https://holguin.vercel.app) · [3D version](https://holguin.vercel.app/3d) · [Open Door case study](https://holguin.vercel.app/open-door/)

![Cover of the 3D portfolio](https://raw.githubusercontent.com/juanjoseholguin/juanjoseholguin/main/assets/portfolio.webp)

Built with JavaScript, Three.js and Vite. No framework.

## What's inside

| Folder | What it is |
|---|---|
| `marca/` | The home page |
| `index.html` and `src/` | The 3D version, at `/3d` |
| `open-door/` | The Open Door case study |
| `api/` | Vercel functions for the site's questions, contact form and projects |
| `public/data/profile.json` | Texts, awards, experience and links |

In the 3D version, keys 1 to 4 switch between four looks (3D, Pixel, Toon and Wireframe) and R rolls the dice.

## Run it

```bash
npm install
npm run dev
```

`npm run editar` opens an editor in the browser to change the content of `profile.json` without touching code.

## Projects come from Behance

`npm run sync` reads my public Behance profile and saves the projects in `public/data/projects.json`. No keys needed. A GitHub Action runs it every few hours, and each change on `main` is published on Vercel. The editor decides which projects are hidden.

## Contact

[Behance](https://www.behance.net/juanjoseholguin) · [LinkedIn](https://www.linkedin.com/in/juan-jos%C3%A9-holgu%C3%ADn-b67062292/) · juanjoseholguindesign@gmail.com
