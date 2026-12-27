# The 3D scenes

All six semesters' 3D models are scenes in `public/assets/js/scenes/`, one folder each, laid out alike. The page places one
with `<Scene page="sem5.html" />` (Semester 1, an ordinary `.glb` model, with `<Model page="sem1.html" />`: see
`tools/models/`), and `public/assets/js/scene.js` starts it.

## Where things are

| File in `semN/` | What it holds |
| --- | --- |
| `index.js` | The list of parts, in the order they are made. Start here |
| `look.js` | Canvas, camera, colours, materials, light, pens: what the rest draws with |
| `design.js` | The design itself, with its rooms and furniture |
| `context.js` | What is around the design: ground, street, garden, neighbours |
| `background.js` | What is behind everything: sky, clouds, sea, wind |
| `life.js` | People, animals, vehicles and whatever moves in it |
| `finish.js` | What goes over the whole picture: print, paper, outlines |
| `night.js` | What changes after dark |
| `views.js` | Where it is seen from: named views, the story, buttons, turning by hand |
| `frame.js` | What happens on every frame, and when the size changes |
| `measures.js` | Colours and levels that several of these share |
| `shaders/` | The drawing code (GLSL), in files named after the ones that use it: `shaders/sky.js` for `background/sky.js` |

A longer piece has a file of its own in a folder of the same name: `design/roof.js` belongs to `design.js`. A scene leaves
out what it doesn't need. A few things sit where they are drawn: the skies of Semesters 1, 2 and 6 are painted in `look/`, with the
paper, and Semester 1's garden comes with its model.

What the scenes share is in `kit/`: `build.js` (puts the parts together), `pack.js` (loading), `stage.js` (running, pausing
off screen, tilt), `controls.js` (canvas, button rows, Night) and `ease.js`.

## Order and names

Every `index.js` lists its parts in the order of the table, and `kit/build.js` stops with a message if one is out of place. A
part can use anything made above it. The design comes before its context because the ground and street are sized from it.

Chance is always the same (`kit/chance.js`), and each part has a seed of its own, so a new bench doesn't move the leaves on a
tree. In Semester 2, `handFrom` does the same for the pen strokes.

Names say what a thing is: `geometry`, `mesh`, `material`, `points`, `flight`. Short ones are only for the usual: `x y z`, `w h`,
`i j k`, `dt`, and `T` for three.js. `SHARED` holds the values every shader of a scene reads; inside the shaders those keep
short names of their own.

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
part can ask for. A part can only use what is above it, and where
two surfaces lie on each other, the later one is drawn over the earlier.

A shader is a piece of text in `shaders/`. One that needs a value from the scene when it is made is a function that asks for
it (`seaVertex({ WAVE, WATERLINE })`); what changes while it runs comes in through its uniforms.

To see one layer alone, add `only` to the address: `sem4.html?3d&only=design#model`, or several, `only=design,context`. The
layers are `background`, `context`, `design` and `life`. In Semester 1 the garden and the book's pages are inside the model,
so they stay with `design`.

## Did it change anything else?

Take pictures before a change and after it, on the same computer, and compare them:

    npm run pictures -- before
    npm run pictures -- after
    npm run pictures:compare -- before after

They show each scene's views, story and night, with a clock and random numbers that are the same every time. Add `sem4` after the
name for one scene only. The comparison lists what differs and saves copies with the changed pixels in red. A few pixels may
flicker between runs, mostly in Semester 4; these are listed as specks. A new view or button in a scene needs a line in
`pictures.ts`, except in Semester 2, where every button is pressed.

## The packs

Semesters 2 to 6 each download one file, `assets/projects/semN/scene.pack`, made from a working folder (not in this repository) that
holds `model.json`, `model.bin`, `sprites.json` and `tex/`:

    python tools/scenes/pack.py <working folder> public/assets/projects/sem5/scene.pack <list of pictures in tex/>

Semester 2's pen strokes need to know which way each piece runs, so its pack has a tool of its own, and no pictures:

    python tools/scenes/pack-pen.py <working folder> public/assets/projects/sem2/scene.pack

Semester 6 draws its colours in code, so its pack has no pictures either:

    python tools/scenes/pack-house.py <working folder> public/assets/projects/sem6/scene.pack

They need Python with numpy, and `pack.py` needs Pillow. The poster is a 1600 × 1000 screenshot of the scene.
