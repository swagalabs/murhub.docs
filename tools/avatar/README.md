# Tattoo try-on: the 3D avatar

The try-on screen of the Morfana beta shows a live 3D figure. People choose a body, pose, skin, face, hair, makeup, nails and clothes, and put tattoos on it: fresh, healed, or after 5 and 10 years. **My photo** does the same on a photo of the person's own arm, leg or back. The result can be shared as a picture, a before / after, or a short video, and goes with a booking. Everything runs in the browser. Looks, photos and uploaded sketches stay on the device.

## See it

```
python3 -m http.server 8000
```

Run this in the repository folder and open <http://localhost:8000/beta.html>. In the top bar, pick **Tattoo try-on** in the list of screens. The same prototype as an iPhone app is in `ios/`. Opening `beta.html` as a file doesn't work, because browsers don't load modules and model files that way.

## What is where

| Path | What it does |
|---|---|
| `js/beta-tryon.js`, `css/beta-tryon.css` | The screen inside the prototype. Loads the avatar only when the screen opens |
| `js/avatar/screen.js` | Panel, gestures, undo, saving, handing the picture to a booking |
| `js/avatar/engine.js` | Scene, light, camera, idle motion, `setLook()`, `snapshot()` |
| `js/avatar/model.js`, `materials.js`, `hair.js` | Body and sliders, skin and makeup, hair, lashes and nails |
| `js/avatar/tattoo.js` | Reads a picture, removes the paper, lays it on the skin |
| `js/avatar/clothes.js` | T-shirt, tank top, long sleeve, shorts and trousers, cut from the body and hung on it for every shape and pose |
| `js/avatar/photo.js` | "My photo": finds the arm by its colour, bends the design around it, keeps the ink on the skin |
| `js/avatar/film.js` | The before / after picture and the 7-second video |
| `js/beta-keep.js` | Remembers the login, bookings and chats between launches; Settings → Start the demo again |
| `js/avatar/sizes.js` | Measures the figure: height, chest, waist, hips, arms and legs in centimetres, weight in kilograms. Finds the slider position for a typed number |
| `js/avatar/flash.js` | 23 tattoo designs drawn with code |
| `js/beta-designs.js` | Artists' designs: which artist sells which one, the "Designs" tab, booking a design, the artist's upload screen |
| `js/avatar/catalog.js` | Every colour, hairstyle and preset with its name. Start here to add a colour |
| `js/avatar/store.js` | Saving on the device: `localStorage` and IndexedDB |
| `avatar/` | Built files: the model, hairstyles, thumbnails. Don't edit by hand |
| `tools/avatar/` | The sources of the model and developer pages |

## Rebuild the model

The figure is described by numbers in `character.py` and hairstyles by `hair.py`. Both were written for this project. No downloaded models or scans are used.

```
cd tools/avatar
pip install torch numpy scipy scikit-image fast-simplification pillow
python build.py ../../avatar 76000     # about a minute; QUICK=1 skips the sliders
python hair.py ../../avatar            # a few seconds; always after build.py
python view.py out.png front,face      # a quick look at the sculpt without a browser
```

Hairstyles and beards refer to points of the model by number, so run `hair.py` after every `build.py`.

- The lid curve is written in four places: `lids()` in `character.py`, `FACE` in `materials.js`, `lashGeometry` in `hair.js` and `lids` in `model.js`. Change them together.
- `lab.html` shows the bare avatar. Use `lab` and `tat` in the console.
- `thumbs.html` renders the pictures of `avatar/look/`, `flash.html` shows all tattoo designs.
- A woman and a man have their own profiles in `character.py`, mixed by `male`. Weight and muscle look different on them, so `build.py` also writes corrections named `male*weight`, `male*muscle` and `male*bust`.
- Clothes are made while the page runs, there is nothing to build. `CUTS` in `clothes.js` holds the length, sleeve and looseness of each one; add a new one there and in `catalog.js`.
- `hairline()` in `hair.py` and `uScalp` in `materials.js` are the same formula. Change them together.
- `sizes.js` measures at heights written for the resting figure. Check them after changing proportions.
- After any change to files that the app loads, raise `VERSION` in `sw.js`.

## Limits

- The figure is a smooth adult mannequin without intimate details. A man has nipples, drawn in `materials.js` around a spot that `chest()` in `model.js` finds. The screen opens from 18 years.
- Tattoos: up to 12 at once, the longer side from 2 to 45 cm.
- Weight is an estimate from the volume of the figure. Each measurement has a range that depends on the rest of the body; the screen says what it is.
- Designs that artists upload stay in the browser they were uploaded in. There is no server behind the prototype.
- Uploads: PNG, JPEG or WebP, a sketch up to 12 MB, a photo up to 40 MB.
- Old tattoos on an arm or a leg count as skin: `Skin.whole()` in `photo.js` draws two smooth edges along the limb and adds what lies between them and does not look like the background. A grey tattoo on the very edge can still be missed on a grey background.
- My photo uses no AI and no server. It works best with even light and a background that differs from the skin. The size comes from the avatar's measurements and is an estimate; on a hand, back, chest or neck it uses an average width. If the arm is not found well, drag the tattoo onto it, set **Wrap around**, or switch off **Keep it on the skin**.
- The video needs `MediaRecorder`. Without it only the pictures are offered.
- Ageing is a picture of what usually happens: lines spread and pale. It is not a forecast for one person.
- Ink darkens the skin like real ink, so white ink doesn't show, and dark ink is subtle on dark skin.
- WebGL 2 is required. Without it the screen says so.

## Licences

`js/vendor/three.min.js` is three.js r188 (MIT), reduced to the parts used here. It was bundled with esbuild from an entry file that re-exports the classes used as `T.…` in `js/avatar/`. The model, hairstyles, shaders and tattoo designs are original work for this project.
