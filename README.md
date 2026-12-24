# 3D Math

Type an equation and see its surface in 3D, with tangent planes, estimated volumes, contour lines and vector fields. Live at [3d-math.cmoore.dev](https://3d-math.cmoore.dev).

## Run it

```sh
npm install
npm run dev
npm test
```

## Find your way around

- `src/App.tsx` holds everything the user can change and passes it to the panels and the graph.
- `src/panels/` has the controls. `inputs.tsx` has the text box, slider, checkbox and options they share.
- `src/math/` reads equations and does the calculations. It uses no React or three.js.
- `src/scene/` turns the results into three.js objects. `createScene.ts` sets up the camera, lights and controls.
- `src/Graph.tsx` connects the two. Each part of the graph, such as the surface or the arrows, is a layer that is only redrawn when its own values change.

Inside the graph, x, y and z are the same as in math, with z pointing up.

## Deploy it

```sh
npm run deploy
```

This builds the site and publishes it to Cloudflare Workers, using the settings in `wrangler.toml`.

## Credits

The marching cubes table in `src/math/triangleTable.ts` is by Cory Gene Bloyd, [published by Paul Bourke](https://paulbourke.net/geometry/polygonise/).
