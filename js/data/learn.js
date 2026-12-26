import { MODULES } from './index.js';

// ---- which lesson each module-quiz question comes from (same order as the quiz) ----
export const QUIZ_LESSONS = {
  fundamentals: ['how-a-camera-sees', 'camera-modes', 'camera-modes', 'raw-vs-jpeg', 'holding-and-handling'],
  exposure: ['aperture', 'triangle-in-practice', 'shutter-speed', 'iso', 'metering-histogram', 'metering-histogram'],
  focus: ['af-modes', 'where-to-focus', 'sharpness-troubleshooting', 'where-to-focus', 'sharpness-troubleshooting'],
  composition: ['rule-of-thirds', 'rule-of-thirds', 'lines-shapes', 'simplify-subtract', 'framing-layers'],
  light: ['quality-of-light', 'direction-of-light', 'direction-of-light', 'color-wb', 'golden-hour-planning'],
  'lenses-gear': ['focal-length', 'primes-zooms', 'essential-accessories', 'focal-length', 'essential-accessories'],
  genres: ['portraits', 'landscape', 'street-travel', 'macro-wildlife-night', 'macro-wildlife-night'],
  editing: ['editing-philosophy', 'core-adjustments', 'core-adjustments', 'color-grading', 'retouching-export', 'color-grading'],
  advanced: ['long-exposure', 'long-exposure', 'flash-basics', 'hdr-pano-stacking', 'hdr-pano-stacking'],
  craft: ['deliberate-practice', 'critique-your-work', 'projects-portfolio', 'projects-portfolio', 'projects-portfolio'],
};

// ---- "Fix the shot": what went wrong, and what would you change? ----
const S = (mod, lesson, shot, q, options, answer, why) => ({ mod, lesson, shot, q, options, answer, why });
const SCENARIOS = [
  S('fundamentals', 'camera-modes', 'A mode · +0 EV · snow', 'A child in a red coat on fresh snow. The whole picture came out dull and grey. What do you change?',
    ['Exposure compensation to about +1', 'Exposure compensation to about −1', 'White balance to Tungsten', 'A smaller aperture'], 0, 'The meter pulls bright snow down towards grey. Telling it to go brighter puts the white back. In A mode, changing the aperture alone would not help: the camera would simply rebalance to the same grey.'),
  S('fundamentals', 'holding-and-handling', '1/30s · f/4 · ISO 200 · 135mm', 'A handheld detail of a church carving, slightly smeared all over. The carving is not moving. Best first fix?',
    ['Switch to continuous autofocus', 'Raise ISO so the shutter can reach about 1/250s', 'Close down to f/11', 'Move the focus point'], 1, 'At 135mm the guide is about 1/135s or faster, so 1/30s invites shake. Three stops more ISO (200 to 1600) buys 1/250s. Closing down would make the shutter slower still.'),
  S('exposure', 'triangle-in-practice', '1/500s · f/2.8 · ISO 400', 'The exposure is right, but you want f/5.6 so both faces are sharp. Keeping the shutter at 1/500s, what must ISO become?',
    ['ISO 800', 'ISO 100', 'ISO 1600', 'ISO 3200'], 2, 'f/2.8 to f/5.6 is two stops less light, so ISO must rise two stops: 400 to 800 to 1600.'),
  S('exposure', 'shutter-speed', '1/125s · f/5.6 · ISO 200', 'Children running at a party. The room is sharp but every child is blurred. What do you change?',
    ['Use a tripod', 'Speed the shutter up to 1/500s and raise ISO to 800', 'Slow the shutter to 1/60s', 'Turn on image stabilisation'], 1, 'A sharp room means the camera was steady and the subjects moved. Only a faster shutter freezes them. Tripods and stabilisation deal with camera movement, not running children.'),
  S('focus', 'where-to-focus', '1/400s · f/1.4 · 85mm', 'A close portrait: the ear is crisp, the eyes are soft, and you focused in the centre and then recomposed. What works next time?',
    ['Place the focus point (or eye AF) directly on the near eye', 'Raise the ISO', 'Use a slower shutter', 'Focus on the ear and lean back'], 0, 'At f/1.4 up close, depth of field is so thin that swinging the camera moves focus off the eye. Put the focus point where the eye is in the final framing.'),
  S('focus', 'sharpness-troubleshooting', '1/1000s · f/4 · bird on a branch', 'The bird is soft but the twigs just behind it are razor sharp. What happened?',
    ['Camera shake', 'Diffraction', 'Subject movement', 'The camera focused behind the subject'], 3, 'If something in the frame is sharp, the problem is where focus landed. Use a smaller focus point and place it on the bird.'),
  S('composition', 'rule-of-thirds', 'Cyclist, right edge of frame', 'A cyclist heading right is placed tight against the right-hand edge. The picture feels cramped. What helps most?',
    ['Tilt the camera', 'Leave space on the right, ahead of the cyclist', 'Leave more space behind the cyclist', 'Add a vignette'], 1, 'Moving subjects need room to move into. Put the open space ahead of the direction of travel.'),
  S('composition', 'simplify-subtract', 'Portrait in a park', 'A good expression, but a lamp post grows out of your friend’s head. What is the quickest fix on the spot?',
    ['Remove it later in editing', 'Raise the shutter speed', 'Take a step to one side', 'Switch to black and white'], 2, 'One step shifts the background relative to the subject. Checking edges and background before pressing the shutter costs a second; retouching costs ten minutes.'),
  S('light', 'quality-of-light', 'Noon · clear sky', 'A noon portrait has black eye sockets and a hard nose shadow. You cannot come back later. What do you do?',
    ['Move them into open shade', 'Ask them to look up at the sun', 'Use a narrower aperture', 'Lower the ISO'], 0, 'Open shade swaps a small, hard source overhead for a large, soft one. Aperture and ISO change brightness, not the shape of the shadows.'),
  S('light', 'color-wb', 'Open shade · Daylight white balance', 'A portrait in the shade of a building makes the skin look cold and slightly blue. What do you adjust?',
    ['Reduce saturation', 'Move white balance towards Shade (warmer)', 'Move white balance towards Tungsten', 'Raise contrast'], 1, 'Shade is lit by blue sky. The Shade preset adds warmth to compensate; Tungsten would push it bluer still.'),
  S('lenses-gear', 'focal-length', '24mm · 40cm away', 'A headshot makes your friend’s nose look huge. What fixes it?',
    ['Stay put and crop tighter', 'Use a wider aperture', 'Step back and use a longer focal length', 'Shoot from below'], 2, 'Perspective comes from distance. From further back the nose and ears are at nearly the same distance, and the longer lens fills the frame again.'),
  S('lenses-gear', 'essential-accessories', 'Pond · midday glare', 'You want to see the fish, but the surface is all white glare. What helps before you press the shutter?',
    ['A 10-stop ND filter', 'On-camera flash', 'A polariser, rotated until the glare fades', 'A higher ISO'], 2, 'A polariser blocks much of the light reflected off water. An ND filter only makes everything darker, and flash adds a new reflection.'),
  S('genres', 'portraits', 'Window light · f/2 · 1/200s', 'Window portrait: the lit side of the face is lovely, the far side falls to black. You want it softer. What do you add?',
    ['A second window behind you', 'Direct flash', 'A smaller aperture', 'Something white on the shadow side to bounce light back'], 3, 'A reflector, white card or even a bedsheet lifts the shadows while keeping the shape the window gives.'),
  S('genres', 'macro-wildlife-night', '30s · f/2.8 · ISO 3200 · 50mm', 'Your stars are short dashes instead of points. What is the most direct fix?',
    ['Shorten the shutter to about 10s', 'Lengthen the shutter to 60s', 'Lower the ISO', 'Focus closer'], 0, '500 ÷ 50 = 10 seconds. The Earth’s rotation shows beyond that, and longer lenses show it sooner.'),
  S('editing', 'core-adjustments', 'Highlights −100 · Shadows +100 · Clarity +60', 'Your landscape edit looks crunchy, grey and glowing around the hills. What is the best next step?',
    ['Add more clarity', 'Pull those sliders back and re-set the black and white points', 'Increase saturation', 'Sharpen again'], 1, 'Extreme recovery flattens the light and creates halos. Ease back, then restore depth with the black and white points.'),
  S('editing', 'retouching-export', 'Exported in ProPhoto RGB', 'Your photo looks rich in the editor but dull and off-colour on the web. What do you change?',
    ['Export as sRGB', 'Export larger', 'Add saturation before export', 'Export at 300 DPI'], 0, 'sRGB is the safe choice for screens. Wide-gamut files can look dull wherever the profile is ignored, and DPI only matters for print.'),
  S('advanced', 'long-exposure', '10-stop ND · autofocus on · 30s', 'A long-exposure seascape: beautiful water, but everything is out of focus. What went wrong?',
    ['The tide moved the tripod', 'The camera tried to focus through the dark filter', 'ISO was too low', 'The aperture was too small'], 1, 'Autofocus struggles through ten stops of glass. Focus first, switch to manual focus, then fit the filter.'),
  S('advanced', 'flash-basics', 'Flash on camera · pointing forward', 'Indoor party photos: shiny faces and hard shadows on the wall behind. The ceiling is low and white. What do you do?',
    ['Raise flash power', 'Move people closer to the wall', 'Tilt the flash up and bounce it off the ceiling', 'Use a faster shutter'], 2, 'The ceiling becomes a big, soft source. More power aimed straight ahead only makes the same harsh light brighter.'),
  S('craft', 'critique-your-work', '400 frames from one weekend', 'You like about sixty of them and feel stuck. What moves you forward fastest?',
    ['Edit all sixty', 'Post all sixty and count the likes', 'Buy a sharper lens', 'Choose five and write one line on what each is about'], 3, 'Choosing forces you to say what matters. If you cannot finish the sentence, the photo probably is not one of the five.'),
  S('craft', 'deliberate-practice', 'Shooting daily · no progress', 'You shoot every day but your pictures look the same as six months ago. What should change?',
    ['Shoot twice as many', 'Work on one specific weakness per outing, then review it', 'Take a month off', 'Switch camera brand'], 1, 'Volume repeats habits. One chosen difficulty plus an honest review is what changes them.'),
];

// ---- every practice card: module quiz questions + scenarios ----
export const CARDS = [
  ...MODULES.flatMap(m => m.quiz.map((q, i) => ({ ...q, id: `${m.id}:q${i}`, mod: m.id, lesson: QUIZ_LESSONS[m.id][i] }))),
  ...SCENARIOS.map((s, i) => ({ ...s, id: `s${i}` })),        // append only: ids are saved in accounts
];

// ---- learning paths: goal-led routes through the same lessons ----
export const TRACKS = [
  { id: 'complete', name: 'The complete course', blurb: 'Every lesson, in order.', lessons: MODULES.flatMap(m => m.lessons.map(l => `${m.id}/${l.id}`)) },
  { id: 'people', name: 'Family & portraits', blurb: 'Faces, window light, moving children.', lessons: ['fundamentals/camera-modes', 'exposure/aperture', 'exposure/shutter-speed', 'focus/where-to-focus', 'focus/af-modes', 'light/quality-of-light', 'light/direction-of-light', 'composition/simplify-subtract', 'genres/portraits', 'advanced/flash-basics', 'editing/core-adjustments'] },
  { id: 'travel', name: 'Travel & street', blurb: 'Quick reactions and stronger frames.', lessons: ['fundamentals/camera-modes', 'exposure/triangle-in-practice', 'exposure/iso', 'composition/rule-of-thirds', 'composition/lines-shapes', 'composition/framing-layers', 'light/golden-hour-planning', 'lenses-gear/focal-length', 'genres/street-travel', 'editing/editing-philosophy', 'editing/core-adjustments'] },
  { id: 'landscape', name: 'Landscape & night', blurb: 'Tripods, big skies, long shutters.', lessons: ['fundamentals/raw-vs-jpeg', 'exposure/aperture', 'exposure/metering-histogram', 'focus/sharpness-troubleshooting', 'composition/framing-layers', 'light/golden-hour-planning', 'lenses-gear/essential-accessories', 'genres/landscape', 'genres/macro-wildlife-night', 'advanced/long-exposure', 'advanced/hdr-pano-stacking', 'editing/color-grading'] },
  { id: 'editing', name: 'Better editing', blurb: 'From card to finished picture.', lessons: ['fundamentals/raw-vs-jpeg', 'exposure/metering-histogram', 'light/color-wb', 'editing/editing-philosophy', 'editing/core-adjustments', 'editing/color-grading', 'editing/retouching-export', 'craft/critique-your-work', 'craft/projects-portfolio'] },
];

// ---- what to look for in your own frame, per module ----
export const SHOT_CHECKS = {
  fundamentals: ['I chose the mode or setting on purpose', 'It is sharp where I wanted when viewed at 100%', 'I can say what I would change next time'],
  exposure: ['Important highlights still hold detail', 'The shutter froze or blurred movement as I intended', 'I know which of the three settings I gave up, and why'],
  focus: ['The most important point is the sharpest point', 'Any blur is there on purpose', 'If it is soft, I can name the cause'],
  composition: ['My eye lands on the subject first', 'I checked all four edges and corners', 'Nothing in the frame could be removed'],
  light: ['I can point to where the light came from', 'The shadows suit the mood', 'The colour of the light looks deliberate'],
  'lenses-gear': ['I chose where to stand before choosing the zoom', 'The background size and distance help the subject', 'The focal length suits the subject’s shape'],
  genres: ['I planned the light, or waited for it', 'There is a clear moment, gesture or anchor', 'I treated the people, place or animals with care'],
  editing: ['It still looks like a photograph', 'I compared before and after', 'I can explain every adjustment'],
  advanced: ['The technique serves the picture', 'What should be still is sharp', 'I know which setting to change for the next try'],
  craft: ['I can say what it is about in one sentence', 'It would earn a place beside my best work', 'I chose it over at least five others'],
};
