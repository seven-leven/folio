# 3D models for the project pages

Semester 1 shows its model as an ordinary `.glb` file, with the scripts in `public/assets/js/scenes/sem1/` (see
`tools/scenes/README.md` for how the scenes are laid out). Another page can do the same: copy that folder under the page's
name, then take three steps.

**1. Give the project a `model` entry** in `src/data/projects.json`:

```json
"model": {
  "file": "assets/projects/sem4/model.glb",
  "poster": "assets/projects/sem4/model-poster.webp",
  "alt": "What the model shows, for screen readers",
  "caption": "The final Rhino model.",
  "clay": false
}
```

`clay: true` starts the viewer as a white card model. Use it when the model's colours are only Rhino layer colours.
Visitors can switch it either way with the Clay button.

**2. Put the viewer on the page**, inside a section with the page's own heading:

```html
<section id="model" class="animate-on-scroll-target">
  <h2>The Model</h2>
  <Model page="sem4.html" />
</section>
```

The `Model` component (`src/components/Model.astro`) renders the viewer, its poster, the download link with the model's size, and
the three.js import map.

**3. Make the model and its poster** from the SketchUp or Rhino file:

```
npm run model -- sem4 "C:\path\to\model.3dm"
```

It runs Rhino 8 (import, export FBX, quit; FBX because Rhino's glTF writer fails on some Enscape materials), then
Blender with `web-model.py`, then opens the page in headless Chrome and saves the viewer's first view as the poster. To
retake only the poster (after changing the views in `views.js`), run `npm run model -- sem4 --poster`.

## Looks, details and moving parts

A `look` in the project's `model` entry draws the live model like the project's main image: `watercolour`, in
`look/watercolour.js`. `from` and `inside` set the two views, and `soft` names a material to press (`life/soft.js`). See `src/lib/site.ts` for each.

Semester 1's model is finished by `sem1-details.py`, from its drawings and watercolour: the open door, books, LED strips,
fan, garden and tree. Run it after `npm run model -- sem1 …`, on that fresh file, then retake the poster:

```
blender -b --python tools/models/sem1-details.py -- public/assets/projects/sem1/model.glb
npm run model -- sem1 --poster
```

An object named `Context …` is scenery: the views and the section cut ignore it. `Page`, `Fan head` and `Fan blades` move.

`sem1.html?3d#model` opens the page with its model running; `?3d=night`, `?3d=inside` and `?3d=night,inside` work too.

## What `web-model.py` does

- Drops stray objects more than 30 m from the rest (Semester 3 had one 180 m away).
- Drops the ground plane: flat faces at the lowest level larger than 5 m² (`--ground` changes that). SketchUp models
  often sit on one.
- Turns pure black materials (SketchUp's default) dark grey.
- Joins everything into one mesh and welds duplicate vertices.
- Centres the model with its lowest point at 0, which is what the viewer frames from.
- Keeps it under 400,000 triangles (`--max-tris`). It first merges faces that are flat to within 1°: that took Semester
  3 from 3.2 million to 159,000 with no visible change. If it's still over, it simplifies the densest parts.
- Makes materials that aren't metal matte, since FBX brings them in glossy.
- Keeps only colour textures: roughness, normal and displacement maps are dropped.
- Shrinks textures to 1024 px WebP and Draco-compresses the geometry.

The Reading Nook went from 9.3 MB to 0.4 MB. Check that the size it prints is in metres.

Glass is recognised by its material name ("glass" anywhere in it) or by being transparent, since the export can lose
SketchUp's opacity.

## three.js

three.js is vendored in `public/assets/vendor/three/`: version 0.186.1, from jsDelivr. It's `build/three.module.min.js`,
plus `build/three.core.min.js` saved as `three.core.js` (the name the module imports), plus the addons the viewer uses.
To update it, download the same files for the new version.

Rhino and Blender are looked up in their default Windows install folders. Set `RHINO_PATH` or `BLENDER_PATH` if they're
somewhere else.
