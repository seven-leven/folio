# The 3D scenes

All six semesters' 3D models are scenes in `public/assets/js/scenes/`, one folder each, laid out alike. The page places one
with `<Scene page="sem5.html" />` (Semester 1, an ordinary `.glb` model, with `<Model page="sem1.html" />`: see
`tools/models/`), and `public/assets/js/scene.js` starts it.

## Where things are

| File in `semN/` | What it holds |
| --- | --- |
| `index.js` | The list of parts, in the order they are made. Start here |
| `look.js` | Canvas, colours, materials, light, pens, and the print or paper over the picture |
| `background.js` | What is behind everything: sky, clouds, sea, wind |
| `context.js` | What is around the design: ground, street, garden, neighbours |
| `design.js` | The design itself, with its rooms and furniture |
| `life.js` | People, animals, vehicles and whatever moves in it |
| `night.js` | What changes after dark |
| `views.js` | Cameras, named views, the story, buttons, turning by hand |
| `frame.js` | What happens on every frame, and when the size changes |
| `measures.js` | Colours and levels that several of these share |
| `shaders/` | The drawing code (GLSL), in files named after the ones that use it: `shaders/sky.js` for `background/sky.js` |

A longer piece has a file of its own in a folder of the same name: `design/roof.js` belongs to `design.js`. A scene leaves
out what it doesn't need. A few things sit where they are drawn: the skies of Semesters 1, 2 and 6 are painted in `look/`, with the
paper, and Semester 1's garden comes with its model.

What the scenes share is in `kit/`: `build.js` (puts the parts together), `pack.js` (loading), `stage.js` (running, pausing
off screen, tilt), `controls.js` (canvas, button rows, Night) and `ease.js`.

## Changing one

A part is a function. It asks by name for what it needs of what was made before it, and returns what it adds:

```js
/** The tree at the entrance */
export function tree({ scene, wood }) {
  const trunk = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 4), wood);
  scene.add(trunk);
  return { trunk };
}
```

Then add it to `index.js`: `["context", context.tree],`. Values that change while the scene runs are in `state`, which every
part can ask for. Keep the order of the list unless you mean to change it: a part can only use what is above it, and where
two surfaces lie on each other, the later one is drawn over the earlier.

A shader is a piece of text in `shaders/`. One that needs a value from the scene when it is made is a function that asks for
it (`seaVertex({ WAVE, WL })`); what changes while it runs comes in through its uniforms.

To see one layer alone, add `only` to the address: `sem4.html?3d&only=design#model`, or several, `only=design,context`. The
layers are `background`, `context`, `design` and `life`. In Semester 1 the garden and the book's pages are inside the model,
so they stay with `design`.

## The packs

Semesters 2 to 6 each download one file, `assets/projects/semN/scene.pack`, made from a working folder (not in this repository) that
holds `model.json`, `model.bin`, `sprites.json` and `tex/`:

    python tools/scenes/pack.py <working folder> public/assets/projects/sem5/scene.pack <list of pictures in tex/>

Semester 2's pen strokes need to know which way each piece runs, so its pack has a tool of its own, and no pictures:

    python tools/scenes/pack-pen.py <working folder> public/assets/projects/sem2/scene.pack

Semester 6 draws its colours in code, so its pack has no pictures either:

    python tools/scenes/pack-house.py <working folder> public/assets/projects/sem6/scene.pack

They need Python with numpy, and `pack.py` needs Pillow. The poster is a 1600 × 1000 screenshot of the scene.
