# Drawn 3D scenes

Semester 5's model is a scene of its own instead of a model in the viewer: `public/assets/js/scenes/sem5.js`, started by
`public/assets/js/scene.js`, placed with `<Scene page="sem5.html" />`. `scenes/stage.js` holds what scenes share.

A scene downloads one file, `assets/projects/semN/scene.pack`, made from a working folder (not in this repository) that
holds `model.json`, `model.bin`, `sprites.json` and `tex/`:

    python tools/scenes/pack.py <working folder> public/assets/projects/sem5/scene.pack <list of pictures in tex/>

It needs Python with numpy and Pillow. The poster is a 1600 × 1000 screenshot of the scene.
