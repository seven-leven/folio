# Drawn 3D scenes

The models of Semesters 2 to 6 are scenes of their own instead of models in the viewer: `sem2.js` (a pen drawing with named views, with its `sem2-*.js`; `sem2-pen.js` holds a hatch for each material), `sem3.js` (a story the slider moves through, with its `sem3-*.js`), `sem4.js` (with its parts in
`sem4-*.js`) and `sem5.js` (with its `sem5-*.js`; `sem5-brushes.js` places stamps from the pack's `brush` sheet along strokes, `sem5-flock.js` moves the fish and birds) and `sem6.js` (a story, a walk, the shops, a section and a night, with its `sem6-*.js`) in `public/assets/js/scenes/`, started by `public/assets/js/scene.js` and placed with
`<Scene page="sem5.html" />`. `scenes/stage.js` holds what scenes share.

A scene downloads one file, `assets/projects/semN/scene.pack`, made from a working folder (not in this repository) that
holds `model.json`, `model.bin`, `sprites.json` and `tex/`:

    python tools/scenes/pack.py <working folder> public/assets/projects/sem5/scene.pack <list of pictures in tex/>

Semester 2's pen strokes need to know which way each piece runs, so its pack has a tool of its own, and no pictures:

    python tools/scenes/pack-pen.py <working folder> public/assets/projects/sem2/scene.pack

Semester 6 draws its colours in code, so its pack has no pictures either:

    python tools/scenes/pack-house.py <working folder> public/assets/projects/sem6/scene.pack

They need Python with numpy, and `pack.py` needs Pillow. The poster is a 1600 × 1000 screenshot of the scene.
