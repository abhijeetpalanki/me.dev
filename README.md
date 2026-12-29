# Abhijeet Palanki's website

A personal website in two views.

- **3D view:** a white, black and gold robot made of small blocks. It opens as the AP logo and turns into each section: a staircase of jobs, a crew of six for skills, a house with eight playable projects, a story in gold points, and a sheet of paper to write on.
- **Simple view:** the same content as pages to read. It opens by itself where 3D can't run, and first for people whose device asks for less motion. The button at the top switches views and remembers the choice on that device.

Built with Next.js (App Router), React, TypeScript and Three.js. It is exported as static files, so any host can serve it.

## Run it

Node 20.9 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # writes the site to out/
npm run preview      # serves out/
npm run typecheck
npm run lint
```

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/content` | Every word on the site: jobs, skills, projects, the story, titles and descriptions. Change text here and both views follow. |
| `src/app` | The pages, the share picture, the icons, the site map and `robots.txt`. |
| `src/components/words` | The simple view, rendered on the server. |
| `src/components/live` | The words and buttons that lie over the 3D. |
| `src/components/site` | The header, the menu, the view switch and the logo that shows while the 3D loads. |
| `src/lib` | How it all works together. `director.ts` runs the 3D: loading, frames and moving between sections. |
| `src/world` | The 3D itself. It knows nothing of React or the page. |
| `netlify` | The two small functions that keep and mail the private counts. |
| `public/rooms` | The pictures that roll down in a room before a project opens, 640 by 400. |

The address of the site is one line, `SITE_URL` in `src/content/site.ts`. Canonical links, the share card, the site map and `robots.txt` all read it.

## How it loads

The server sends the name, the title, the menu and the logo as plain HTML and CSS, so they show before any script runs. The 3D code is a separate download that only starts in the 3D view. The logo and the robot are built first, in small pieces between frames. The other sections are built while Home is on, so a jump from the menu finds everything ready. If the 3D can't start, a part of its code doesn't arrive, or it needs more than 25 seconds in front of someone, the simple view opens. If the device takes the 3D away while it runs, as phones do with pages in the background, it's built again.

## Contact

A note can go two ways:

- **`NEXT_PUBLIC_NOTES` is `off`**: the form opens an email with the note in it, and says so.
- **It is `on`** (as it is in `netlify.toml` now): the page hands the note to Netlify Forms, which mails it on. There is no key and no server code. `public/__forms.html` tells Netlify which fields to expect, and `src/lib/note.ts` sends them.

Switch it on in this order, or notes get lost without anyone knowing:

1. In Netlify, open the site's **Forms** and enable form detection.
2. Under **Forms > Submission notifications**, add an email notification for the form `note`.
3. Set `NEXT_PUBLIC_NOTES = "on"` in `netlify.toml` and deploy.
4. Send yourself a note from the live page, and check that it arrives.

## Counts

With `NEXT_PUBLIC_COUNTS` on, a page says once, when it is left, that there was a visit, that a tour was started or finished, and that the resume was opened. `netlify/functions/tally.mts` adds this to the day's totals in the site's own Netlify Blobs store, and `netlify/functions/weekly.mts` mails them to the owner every Monday, through the same form as a note.

- Only totals for a day are kept. No address, cookie, browser or time of a visit is stored.
- Nothing is sent while someone uses the site, and a blocked or failed count changes nothing for them.
- Open the site once with `/?not-me` to leave a browser of your own out.
- Set it to `off` in `netlify.toml` and deploy to stop counting.

## Check it with Lighthouse

Lighthouse needs the site at an address it can open.

1. Put the site online, or run `npm run build` and then `npm run preview`.
2. **In Chrome:** open the site in an Incognito window, so extensions don't count. Open DevTools (F12), then the **Lighthouse** tab. Pick **Navigation**, **Mobile** and all categories, and press **Analyze page load**. Then do the same for **Desktop**.
3. **Once it is online:** open [PageSpeed Insights](https://pagespeed.web.dev), paste the address and press **Analyze**. It tests mobile and desktop on Google's own machines.
4. Test `/` and one other page, such as `/jobs`. Press **Simple view** on the page and test again to compare the two views.
5. Run each test three times and use the middle result, because the numbers move from run to run.

Aim for: largest content painted within 2.5 seconds, layout shift under 0.1, and answers to a tap within 200 milliseconds.

The 3D view draws all the time, so its mobile performance score will be lower than the simple view's. Test machines often have no graphics card, which makes 3D look slower there than on a real phone.

## Put it online

`netlify.toml` has the build command, the folder and the headers. Netlify needs no other settings.

## Fonts

Space Grotesk and Instrument Sans, both under the SIL Open Font License. The licenses are in `src/fonts`.

## Licenses

`public/licenses.txt` holds the licenses of the open source software that goes out with the site: Next.js, React, three.js, the state outlines and the fonts.
