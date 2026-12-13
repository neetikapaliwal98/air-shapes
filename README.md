# Air Shapes

Turn on your camera and summon shapes in the air with your hands.

✨ **Try it live:** https://neetikapaliwal98.github.io/air-shapes/ (3D shapes; needs a webcam, or use the camera-free demo) · [flat shapes](https://neetikapaliwal98.github.io/air-shapes/flat.html)

## Run
Double-click `start.bat`, or in a terminal in this folder:

    npm install
    npm run dev

Needs Node.js, a webcam, and internet (the hand model downloads from Google and jsDelivr).
Use the address the terminal shows (usually http://localhost:5173) in Chrome or Edge.

## Character summon (main page)
| Do this | Result |
| --- | --- |
| Make an L (thumb and index out, others folded) | A character forms beside your hand |
| Make a fist with the other hand | It dissolves and the next one forms |
| Swipe the L hand away, or drop it | It vanishes; make the L again for the next one |

The character turns continuously until it vanishes.

**3D characters:** drop `.vrm` or `.glb` files into `src/models`. With none there, the drawn
pictures in `src/characters` are shown. Free CC0 anime models:
https://opengameart.org/content/vroid-studio-cc0-models (unzip first).

## 3D shapes (`/shapes.html`)
| Do this | Result |
| --- | --- |
| Raise one hand | A glowing 3D shape floats above it and follows |
| Fingers on that hand | 0 cylinder, 1 circle, 2 square, 3 triangle prism, 4 cube, 5 pentagon prism |
| Other hand: pinch / open | Smaller / bigger |
| Other hand: flick index finger | Spin |
| Other hand: twist wrist | Tilt |

Keep your hands apart. `F` full screen. Shapes live in `src/holo/figures.js`, gestures in `src/holo/gestures.js`.

## Flat shapes (`/flat.html`)

| Do this | Result |
| --- | --- |
| Pinch on empty space and drag | Create a shape; drag further for bigger |
| Pinch on a shape and move | Move it |
| Pinch the same shape with both hands | Resize and rotate |
| Pinch a shape, drop it on **bin** | Delete it |
| Pinch a toolbar circle | Pick shape or colour, undo, clear |

The mouse works too (hold the button = pinch). Keys: `Z` undo, `C` clear, `F` full screen.

## Change things
- New shapes and colours: `src/shapes.js`
- What a pinch does: `src/scene.js`
- Pinch sensitivity: top of `src/hands.js`
- Look: `src/draw.js`

Camera frames are processed on your computer. MediaPipe sends Google usage and performance metrics.

## Filming

- **R** records a 9:16 video (1080x1920) after a 3-2-1 countdown. Press again to stop; it saves to Downloads. No sound.
- **V** shows the 9:16 frame, **L** shows or hides the hand lines, **H** hides the buttons and text, **F** is fullscreen.
- Auras follow the file order: 1st embers, 2nd petals, 3rd butterflies, 4th energy swirl.

## Moves

- **L** with one hand: a character arrives through a magic circle, with a name card.
- **Fist:** next character.
- **Open your other palm** while a character is out: its power move. Close and reopen to repeat.
- **Both palms open** for a moment: finale, all characters circle. Fist ends it.

## Characters

The character pictures are not included in this repo. Add your own to `src/characters` (transparent PNG) or 3D models to `src/models`, using art you have the rights to use.
