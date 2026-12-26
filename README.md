# me.dev

My portfolio site: [abhijeetpalanki.netlify.app](https://abhijeetpalanki.netlify.app/)

A single page that is one 3D space. It opens on a laptop, a phone and a kiosk, takes them apart as you scroll, and shows that they share one core. The same three devices then run my projects. After that the view moves on to a chest of drawers with my jobs, a keyboard with my skills, and the finished logo with a button for each way to reach me. Everything in it can be tapped, dragged or picked with a keyboard. The content is kept in step with my resume and LinkedIn.

## Built with

- React 19, TypeScript and Vite 7
- Three.js for the 3D story, loaded after the page is readable
- Tailwind CSS 4
- Netlify, which deploys every push to `main`

## How it works

- All text lives in [`src/constants/index.ts`](src/constants/index.ts).
- `npm run build` type-checks and builds the site, then renders the page to HTML ([`prerender.mjs`](prerender.mjs)), so the name, the resume and the project links are in `dist/index.html` before any JavaScript runs.
- A small script in `index.html` picks the mode before the first paint: the live 3D story, or still pictures in the normal page flow for anyone with reduced motion, data saver or no WebGL. If the 3D fails later, the page moves to the stills by itself.

- In the 3D version the sections after the projects are steps of the same story. In the ordinary version they are normal page sections ([`src/components/Closing.tsx`](src/components/Closing.tsx)), with the same words.
- The scene measures each step's text and fits itself into the space that is left, so nothing 3D sits behind words at any window size.

The 3D story, in reading order:

| File | What it does |
| --- | --- |
| [`src/scene/timeline.ts`](src/scene/timeline.ts) | The choreography: scroll position in, pose out. Pure functions, no Three.js |
| [`src/scene/framing.ts`](src/scene/framing.ts) | Where devices stand and what the camera sees, for wide and tall windows |
| [`src/scene/mark.ts`](src/scene/mark.ts) | The AP logo as three pieces, one per device |
| [`src/scene/device.ts`](src/scene/device.ts) | A device in three layers: screen, components, core |
| [`src/scene/spring.ts`](src/scene/spring.ts) | The damped spring behind everything that answers a finger |
| [`src/scene/screens/`](src/scene/screens) | What runs on the devices: a playable Sumday round, a working 2048, Shirty's colors, Sponsor Radar |
| [`src/scene/sets/`](src/scene/sets) | The later sections: `Cabinet` (jobs), `Keyboard` (skills), `Desk` (contact), and the `Menu` keys |
| [`src/scene/CoreScene.ts`](src/scene/CoreScene.ts) | Renderer, lights, camera, touch and the loop. Draws only while something moves |
| [`src/components/Stage.tsx`](src/components/Stage.tsx) | Connects scroll, touch, links and text sizes to the scene |
| [`src/components/Story.tsx`](src/components/Story.tsx) | The captions, which are ordinary HTML |

The still pictures come from the same scene: [`scripts/render-stills.mjs`](scripts/render-stills.mjs).

## Accessibility

- One `h1`, landmark regions and a skip link
- Visible keyboard focus on every link, and focus brings a faded caption back into view
- The 3D is hidden from screen readers. Every caption is real text in reading order, and everything you can pick in the scene has a real button or link that does the same
- Every image has alt text, and motion respects `prefers-reduced-motion`
- Project screens show themselves once, in under five seconds, then wait for you

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build with pre-rendered HTML in dist/
npm run preview  # serve the production build
npm run lint
npm run typecheck
```
