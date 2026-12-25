# Drawn 3D scenes

The models of Semesters 3, 4 and 5 are scenes of their own instead of models in the viewer: `sem3.js` (a story the slider moves through, with its `sem3-*.js`), `sem4.js` (with its parts in
`sem4-*.js`) and `sem5.js` (with its `sem5-*.js`; `sem5-brushes.js` places stamps from the pack's `brush` sheet along strokes, `sem5-flock.js` moves the fish and birds) in `public/assets/js/scenes/`, started by `public/assets/js/scene.js` and placed with
`<Scene page="sem5.html" />`. `scenes/stage.js` holds what scenes share.

A scene downloads one file, `assets/projects/semN/scene.pack`, made from a working folder (not in this repository) that
holds `model.json`, `model.bin`, `sprites.json` and `tex/`:

    python tools/scenes/pack.py <working folder> public/assets/projects/sem5/scene.pack <list of pictures in tex/>

It needs Python with numpy and Pillow. The poster is a 1600 × 1000 screenshot of the scene.
