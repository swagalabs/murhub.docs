/* Everything a person can choose. Names are what the screen shows. */
export const CATALOG = {
  skin: [
    ["porcelain", "Porcelain", "#f3d3c0", "#d98a78", "#cf8a80", "#eebfb0"], ["ivory", "Ivory", "#efc8ae", "#d58068", "#c87f72", "#ebb8a5"], ["peach", "Peach", "#e9b998", "#cd745a", "#c07265", "#e5ab93"], ["honey", "Honey", "#dea67f", "#c0684c", "#b4665a", "#daa085"],
    ["olive", "Olive", "#cf9a70", "#ac6044", "#a55f51", "#cf977a"], ["caramel", "Caramel", "#b97f56", "#985034", "#92503f", "#c08a6e"], ["chestnut", "Chestnut", "#96603f", "#7c3f28", "#7a4034", "#aa7460"], ["espresso", "Espresso", "#6f452e", "#5e2f1f", "#5f322b", "#8f6252"], ["ebony", "Ebony", "#4d2f21", "#452318", "#4a2824", "#7a5247"]
  ].map(([id, name, color, warm, lip, nail]) => ({ id, name, color, warm, lip, nail })),
  hair: [["long_straight", "Long straight"], ["long_waves", "Soft waves"], ["curls_long", "Long curls"], ["lob", "Wavy lob"], ["bob", "Classic bob"], ["ponytail", "Ponytail"], ["bun_high", "Top bun"], ["bun_low", "Low bun"], ["afro", "Afro"], ["pixie", "Pixie"], ["quiff", "Quiff"], ["side_part", "Side part"], ["crop", "Textured crop"], ["curls_short", "Short curls"], ["slick", "Slicked back"], ["buzz", "Buzz cut"], ["bald", "Shaved"]].map(([id, name]) => ({ id, name })),
  hairColor: [["black", "Black", "#17120f"], ["espresso", "Espresso", "#2f1d14"], ["brown", "Brown", "#4e301e"], ["chestnut", "Chestnut", "#6b3a20"], ["auburn", "Auburn", "#7c3118"], ["copper", "Copper", "#b5521f"], ["caramel", "Caramel", "#9a6638"], ["honey", "Honey blonde", "#bd8a4c"], ["blonde", "Blonde", "#d9b476"], ["platinum", "Platinum", "#e8dcc4"], ["silver", "Silver", "#a9abb0"], ["wine", "Wine", "#5e1428"], ["rose", "Rose", "#d98a96"], ["coral", "Coral", "#e8674a"], ["lavender", "Lavender", "#9c86c4"], ["blue", "Blue", "#2f5fa8"], ["teal", "Teal", "#1f7a78"]].map(c3),
  eyes: [["brown", "Brown", "#6b3f1f"], ["hazel", "Hazel", "#74552f"], ["amber", "Amber", "#95602a"], ["green", "Green", "#55773f"], ["blue", "Blue", "#4a7ba6"], ["grey", "Grey", "#76848e"], ["dark", "Dark", "#2e1a10"]].map(c3),
  brows: [["soft", "Soft", [0, 0, 1, .92]], ["arched", "Arched", [.3, 1.1, .95, 1]], ["straight", "Straight", [.4, -1.3, 1.05, .95]], ["thick", "Full", [0, .1, 1.45, 1]], ["thin", "Thin", [.6, .5, .62, 1]]].map(([id, name, shape]) => ({ id, name, shape })),
  beard: [["none", "None", 0, 0], ["stubble", "Stubble", .42, 0], ["short", "Short", .72, 0, 1], ["full", "Full", .80, 0, 1], ["moustache", "Moustache", 0, .7, 1]].map(([id, name, skin, lip, grown]) => ({ id, name, skin, lip, grown: !!grown })),
  lashes: [{ id: "none", name: "None", length: 0 }, { id: "natural", name: "Natural", length: .8, count: 1, lower: true }, { id: "volume", name: "Volume", length: 1.12, count: 1.45, lower: true }, { id: "doll", name: "Long", length: 1.4, count: 1.15, lower: true }],
  lips: [["nude", "Nude", "#b9705f"], ["rose", "Rose", "#c2596a"], ["coral", "Coral", "#e0604c"], ["red", "Red", "#b51f2a"], ["berry", "Berry", "#8a2345"], ["plum", "Plum", "#5e2340"], ["brown", "Brown", "#7a3f30"]].map(c3),
  blush: [["peach", "Peach", "#ec8a68"], ["rose", "Rose", "#df6c74"], ["berry", "Berry", "#bd4a62"]].map(c3),
  shadow: [["taupe", "Taupe", "#8a6455"], ["bronze", "Bronze", "#9a5a2c"], ["rose", "Rose", "#c0707a"], ["plum", "Plum", "#6a3a5c"], ["smoky", "Smoky", "#33292b"], ["blue", "Blue", "#3f6a9c"], ["green", "Green", "#4a7a5e"]].map(c3),
  nails: [["milk", "Milk", "#f0dcd2"], ["nude", "Nude", "#d9a08c"], ["rose", "Rose", "#d4748a"], ["coral", "Coral", "#ff6a4d"], ["red", "Red", "#b3121f"], ["wine", "Wine", "#5a0f22"], ["black", "Black", "#121114"], ["white", "White", "#f4f2f0"], ["lilac", "Lilac", "#b59ad0"], ["blue", "Blue", "#2f5fa8"], ["mint", "Mint", "#8fcdb5"], ["gold", "Gold", "#c79a4a"], ["silver", "Silver", "#b9bcc4"]].map(c3),
  nailShape: [["squoval", "Squoval"], ["square", "Square"], ["round", "Round"], ["almond", "Almond"], ["coffin", "Ballerina"], ["stiletto", "Stiletto"]].map(([id, name]) => ({ id, name })),
  nailFinish: [["gloss", "Gloss"], ["matte", "Matte"], ["glitter", "Glitter"], ["chrome", "Chrome"], ["french", "French"], ["ombre", "Ombré"]].map(([id, name]) => ({ id, name })),
  cloth: [["ink", "Ink", "#26262b"], ["sand", "Sand", "#c9a58c"], ["white", "White", "#ece7e2"], ["coral", "Coral", "#ff6a4d"], ["sea", "Sea blue", "#1e4b5f"], ["wine", "Wine", "#6a1f34"], ["sage", "Sage", "#7f9a80"]].map(c3),
  fabric: [["white", "White", "#eeeae5"], ["ink", "Black", "#232327"], ["grey", "Grey", "#9b9a9c"], ["sand", "Sand", "#cdb297"], ["denim", "Denim", "#5d708a"], ["night", "Dark denim", "#2b3547"], ["coral", "Coral", "#ff6a4d"], ["sea", "Sea blue", "#1e4b5f"], ["wine", "Wine", "#6a1f34"], ["sage", "Sage", "#7f9a80"]].map(c3),
  wearTop: [["tee", "T-shirt"], ["tank", "Tank top"], ["long", "Long sleeve"]].map(([id, name]) => ({ id, name })),
  wearBottom: [["shorts", "Shorts"], ["jeans", "Trousers"]].map(([id, name]) => ({ id, name }))
};
/* How the figure stands: degrees for every joint that differs from standing straight (x forward, y turn, z sideways). */
export const POSES = [
  { id: "relaxed", name: "Relaxed", at: { root: [0, -2, 1.6], spine: [-.5, 2, -2.8], chest: [.6, 2, -.9], neck: [1.2, -1, 1.4], head: [-1.2, -1, 2], armL: [4, 0, -4.5], armR: [-2, 0, 8], foreL: [-13, 0, -1], foreR: [-17, 0, 2], handL: [-3, 0, 0], handR: [-4, 0, 1], legL: [-1.5, 7, 2.4], legR: [.8, -3, -2.2] } },
  { id: "open", name: "Arms out", at: { root: [0, 0, 0], spine: [-.5, 0, 0], chest: [-1, 0, 0], neck: [1, 0, 0], head: [-1, 0, 1], armL: [0, -30, 15], armR: [0, 30, -15], foreL: [-6, -28, 3], foreR: [-6, 28, -3], handL: [0, -10, 0], handR: [0, 10, 0], legL: [-.6, 6, 3], legR: [.5, -6, -3] } },
  { id: "hip", name: "Hand on hip", at: { root: [0, -4, 2.4], spine: [-.5, 3, -4], chest: [.6, 2, -1.4], neck: [1.2, -1, 2], head: [-1.2, 2, 2.4], armL: [3, 0, -4.5], armR: [14, 0, -30], foreL: [-12, 0, -1], foreR: [-20, 0, 82], handL: [-3, 0, 0], handR: [0, 0, 12], legL: [-3, 9, 3.4], legR: [.8, -3, -3] } },
  { id: "up", name: "Arm up", at: { root: [0, -2, -1.4], spine: [-1, 0, 3], chest: [-1, 0, 2], neck: [1, 0, -2], head: [-1.2, -4, -4], armL: [-8, 0, 118], armR: [1, 0, 8.5], foreL: [-20, 0, 96], foreR: [-9, 0, 3], handL: [0, 0, 18], handR: [0, 0, 1], legL: [-.6, 6, 1.6], legR: [.5, -3, -1.6] } }
];
function c3([id, name, color]) { return { id, name, color }; }
export function colorOf(kind, id) { return (CATALOG[kind].find((c) => c.id === id) || CATALOG[kind][0]).color; }

export const DEFAULT_LOOK = {
  height: 168, shape: {}, skin: "peach", freckles: 0, hair: "long_waves", hairColor: "chestnut", hairTips: null, eyes: "hazel", brows: "soft", beard: "none", lashes: "natural",
  lips: null, gloss: false, blush: null, shadow: null, liner: false, nails: null, nailShape: "squoval", nailFinish: "gloss", nailLength: .15, top: true, bottom: true, cloth: "ink", wearTop: null, topColor: "white", wearBottom: null, bottomColor: "denim", pose: "relaxed", age: "healed"
};
export const PRESETS = {
  female: { height: 168, shape: { male: 0, weight: .4, nose_w: -.4, nose_l: -.4, chin: -.4, eye_size: .3, smile: .6 }, hair: "long_waves", hairColor: "chestnut", beard: "none", lashes: "natural", brows: "soft", top: true },
  male: { height: 180, shape: { male: 1, weight: .2, muscle: .35, neck: -.6, smile: .5 }, hair: "quiff", hairColor: "espresso", beard: "stubble", lashes: "none", brows: "thick", top: false, lips: null, blush: null, shadow: null, liner: false, nails: null, nailLength: 0 },
  neutral: { height: 174, shape: { male: .5, weight: .2, bust: -1, neck: -.3, nose_w: -.2, smile: .55 }, hair: "crop", hairColor: "honey", beard: "none", lashes: "natural", brows: "straight", top: true }
};
/* One tap to a figure close to yours; the measurements do the rest. */
export const FIGURES = [
  ["slim", "Slim", { weight: -.5 }], ["average", "Average", { weight: .5, muscle: .1 }], ["athletic", "Athletic", { weight: .3, muscle: .75, shoulders: .3, waist: -.3, glutes: .3 }], ["curvy", "Curvy", { weight: .8, bust: .5, waist: -.6, hips: .5, glutes: .7, legs: .3 }],
  ["strong", "Strong", { weight: 1.1, muscle: 1, shoulders: .7, arms: .6, forearms: .4, legs: .4, neck: .4 }], ["soft", "Soft belly", { weight: 1, belly: .8, muscle: 0 }], ["full", "Full", { weight: 1.9 }], ["plus", "Plus size", { weight: 2.8, belly: .3 }]
].map(([id, name, shape]) => ({ id, name, shape }));
