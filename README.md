# Code City

See any GitHub account as a 3D city, and put two cities side by side.

**[Open Code City](https://mubashirdawood.github.io/code-city/)**

![A city](preview.png)

## How to read it

- Each building is one public repository (forks are left out, 100 at most).
- Taller means more code and more stars.
- Lit windows mean it was pushed in the last 90 days.
- The colour is the main language.

Drag to turn, scroll to zoom, hover for details, click a building to open it. **Save picture** downloads what you see; **Copy link** shares it.

Link straight to a city: `?u=NAME`, or `?u=NAME&vs=FRIEND` to compare.

## Privacy and limits

It runs in your browser and reads only public data from GitHub's API. No login, no tracking. GitHub allows about 60 lookups an hour from one network without a login.

## Run it yourself

It is plain HTML and JavaScript with no build step. Serve the folder, for example `python -m http.server`, and open it. Three.js loads from jsDelivr. Tests: `node --test`.

## Licence

MIT
