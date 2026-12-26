# me.dev

My portfolio site: [abhijeetpalanki.netlify.app](https://abhijeetpalanki.netlify.app/)

A single page. It opens on a laptop, a phone and a kiosk, takes them apart as you scroll, and shows that they share one core. Then the same three devices play my projects, and the page ends with experience, skills and contact. The content is kept in step with my resume and LinkedIn.

## Built with

- React 19, TypeScript and Vite 7
- Three.js for the 3D story, loaded after the page is readable
- Tailwind CSS 4
- Netlify, which deploys every push to `main`

## How it works

- All text lives in [`src/constants/index.ts`](src/constants/index.ts).
- `npm run build` type-checks and builds the site, then renders the page to HTML ([`prerender.mjs`](prerender.mjs)), so the name, the resume and the project links are in `dist/index.html` before any JavaScript runs.
- A small script in `index.html` picks the mode before the first paint: the live 3D story, or still pictures in the normal page flow for anyone with reduced motion, data saver or no WebGL. If the 3D fails later, the page moves to the stills by itself.

The 3D story, in reading order:

| File | What it does |
| --- | --- |
| [`src/scene/timeline.ts`](src/scene/timeline.ts) | The choreography: scroll position in, pose out. Pure functions, no Three.js |
| [`src/scene/framing.ts`](src/scene/framing.ts) | Where devices stand and what the camera sees, for wide and tall windows |
| [`src/scene/mark.ts`](src/scene/mark.ts) | The AP logo as three pieces, one per device |
| [`src/scene/device.ts`](src/scene/device.ts) | A device in three layers: screen, components, core |
| [`src/scene/CoreScene.ts`](src/scene/CoreScene.ts) | Renderer, lights and the loop. Draws only while something moves |
| [`src/components/Stage.tsx`](src/components/Stage.tsx) | Connects the page's scroll to the scene |
| [`src/components/Story.tsx`](src/components/Story.tsx) | The captions, which are ordinary HTML |

The still pictures come from the same scene: [`scripts/render-stills.mjs`](scripts/render-stills.mjs).

## Accessibility

- One `h1`, landmark regions and a skip link
- Visible keyboard focus on every link, and focus brings a faded caption back into view
- The 3D is decoration to a screen reader. Every caption is real text in reading order
- Every image has alt text, and motion respects `prefers-reduced-motion`
- Project screens play once and stop within five seconds

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build with pre-rendered HTML in dist/
npm run preview  # serve the production build
npm run lint
npm run typecheck
```
