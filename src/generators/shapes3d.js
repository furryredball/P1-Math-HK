import { numericQuestion, pickOne, shuffleArray } from "./utils.js";

export const SHAPE_LIB = {
  cylinder: { zh: "圓柱體", en: "Cylinder", itemZh: "湯罐", itemEn: "soup can", flat: 2, curved: 1, vertices: 0, edges: 0 },
  cube: { zh: "正方體", en: "Cube", itemZh: "骰子", itemEn: "die", flat: 6, curved: 0, vertices: 8, edges: 12 },
  cuboid: { zh: "長方體", en: "Cuboid", itemZh: "長方形紙巾盒", itemEn: "rectangular tissue box", flat: 6, curved: 0, vertices: 8, edges: 12 },
  cone: { zh: "圓錐體", en: "Cone", itemZh: "雪糕筒", itemEn: "ice-cream cone", flat: 1, curved: 1, vertices: 1, edges: 0 },
  sphere: { zh: "球體", en: "Sphere", itemZh: "足球", itemEn: "football", flat: 0, curved: 1, vertices: 0, edges: 0 },
  pyramid: { zh: "四角錐體", en: "Square pyramid", itemZh: "方底金字塔", itemEn: "square-based pyramid", flat: 5, curved: 0, vertices: 5, edges: 8 }
};

export const SHAPE_KEYS = Object.keys(SHAPE_LIB);
export const shapeName = key => `${SHAPE_LIB[key].zh}（${SHAPE_LIB[key].en}）`;

export const CONCEPT_ASKS = [
  {
    key: "sphere",
    zh: "哪個立體圖形可以向不同方向滾動，而且沒有平面？",
    en: "Which solid rolls in every direction and has no flat face?",
    clueZh: "比較表面：哪個整個表面都是彎曲的？",
    clueEn: "Compare surfaces: which solid is curved all over?",
    solutionZh: "球體沒有平面，可以向不同方向滾動。",
    solutionEn: "A sphere has no flat face and rolls in any direction."
  },
  {
    key: "cone",
    zh: "哪個立體圖形只有 1 個尖頂（頂點）？",
    en: "Which solid has exactly one pointed vertex?",
    clueZh: "留意尖角，圓形邊界不是頂點。",
    clueEn: "Look for pointed corners; a circular rim is not a vertex.",
    solutionZh: "圓錐體有 1 個頂點。",
    solutionEn: "A cone has 1 vertex."
  },
  {
    key: "sphere",
    zh: "哪個立體圖形沒有平面、沒有直棱，也沒有頂點？",
    en: "Which solid has no flat face, no straight edge, and no vertex?",
    clueZh: "找一個完全無尖角、無平面的立體。",
    clueEn: "Find the solid with zero corners and zero flat faces.",
    solutionZh: "球體有 0 個平面、0 條直棱、0 個頂點。",
    solutionEn: "A sphere has 0 flat faces, 0 straight edges, and 0 vertices."
  },
  {
    key: "cube",
    zh: "哪個立體圖形有 6 個一樣大的正方形面？",
    en: "Which solid has 6 identical square faces?",
    clueZh: "比較各面形狀，留意正方形四條邊一樣長。",
    clueEn: "Compare face shapes—all 6 faces must be equal squares.",
    solutionZh: "正方體的 6 個面都是一樣大的正方形。",
    solutionEn: "A cube has 6 identical square faces."
  },
  {
    key: "cylinder",
    zh: "哪個立體圖形的頂和底都是圓形，側面是曲面？",
    en: "Which solid has a circular top and bottom and a curved side?",
    clueZh: "找兩個相同的圓形平面配一個彎曲側面。",
    clueEn: "Look for 2 circular flat faces and 1 curved side.",
    solutionZh: "圓柱體有 2 個圓形平面和 1 個曲面。",
    solutionEn: "A cylinder has 2 circular flat faces and 1 curved surface."
  },
  {
    key: "pyramid",
    zh: "哪個立體圖形有 1 個正方形底和 4 個三角形側面？",
    en: "Which solid has 1 square base and 4 triangular sides?",
    clueZh: "轉動睇吓底面同三角形側面。",
    clueEn: "Rotate to inspect the square base and triangular sides.",
    solutionZh: "四角錐體有 1 個正方形底和 4 個三角形側面，共 5 個平面。",
    solutionEn: "A square pyramid has 1 square base and 4 triangular sides (5 flat faces)."
  }
];

function shapeBase(key) {
  const s = SHAPE_LIB[key];
  return {
    module: "shapes3d",
    helperType: "threejs",
    shapeKey: key,
    printOptions: true,
    solutionZh: `${s.zh}有 ${s.flat} 個平面、${s.curved} 個曲面、${s.vertices} 個頂點和 ${s.edges} 條直棱。`,
    solutionEn: `A ${s.en.toLowerCase()} has ${s.flat} flat faces, ${s.curved} curved surfaces, ${s.vertices} vertices, and ${s.edges} straight edges.`
  };
}

function buildProperty(index) {
  const c = CONCEPT_ASKS[index];
  const keys = shuffleArray([c.key, ...shuffleArray(SHAPE_KEYS.filter(k => k !== c.key)).slice(0, 3)]);
  return {
    module: "shapes3d",
    skillId: "shape_property",
    inputType: "choice",
    level: "3D 圖形概念 · Shape Properties",
    zh: c.zh,
    en: c.en,
    ans: shapeName(c.key),
    options: keys.map(shapeName),
    helperType: "threejs-gallery",
    galleryKeys: keys,
    printOptions: true,
    clueZh: c.clueZh,
    clueEn: c.clueEn,
    solutionZh: c.solutionZh,
    solutionEn: c.solutionEn
  };
}

function buildEveryday(key) {
  const s = SHAPE_LIB[key];
  const base = shapeBase(key);
  const item = k => `${SHAPE_LIB[k].itemZh}（${SHAPE_LIB[k].itemEn}）`;
  return {
    ...base,
    skillId: "shape_everyday",
    inputType: "choice",
    level: "3D 圖形辨認 · Everyday Shapes",
    zh: `哪件日常物件最接近「${s.zh}」？`,
    en: `Which everyday object looks like a ${s.en.toLowerCase()}?`,
    ans: item(key),
    options: shuffleArray([item(key), ...shuffleArray(SHAPE_KEYS.filter(k => k !== key)).slice(0, 3).map(item)]),
    clueZh: "轉動立體，比較平面、曲面同尖角。",
    clueEn: "Rotate the solid and compare its flat faces, curves, and corners.",
    solutionZh: `${s.zh}的例子是${s.itemZh}。${base.solutionZh}`,
    solutionEn: `A ${s.itemEn} matches a ${s.en.toLowerCase()}. ${base.solutionEn}`
  };
}

function buildCount(key, countType) {
  const s = SHAPE_LIB[key];
  const base = shapeBase(key);
  const labels = {
    flat: ["平面", "flat faces", "點按每個平面上色計數，再轉動睇背面！", "Tap each flat face to paint and count it; drag to spin!"],
    curved: ["曲面", "curved surfaces", "點按彎曲嘅表面計數！", "Tap the curved surface to count it!"],
    vertices: ["頂點", "vertices", "點按每個金色尖角計數！", "Tap each pointed corner to count it!"],
    edges: ["直棱", "straight edges", "點按每條綠色直線邊計數！", "Tap each straight green edge to count it!"]
  };
  const label = labels[countType];
  return numericQuestion({
    ...base,
    skillId: "shape_count",
    countType,
    level: `3D 立體圖形：${label[0]} · ${label[1]}`,
    zh: `「${s.zh}」有多少${countType === "edges" ? "條" : "個"}${label[0]}？`,
    en: `How many ${label[1]} does a ${s.en.toLowerCase()} have?`,
    equationLeft: `${s.zh} ${label[0]} =`,
    clueZh: label[2],
    clueEn: label[3]
  }, s[countType], [s[countType] + 1, s[countType] - 1, s[countType] + 2, s[countType] - 2, 0]);
}

export function catalogShapes3D(kind) {
  if (kind === "property") return CONCEPT_ASKS.map((_, index) => buildProperty(index));
  if (kind === "everyday") return SHAPE_KEYS.map(key => buildEveryday(key));
  const questions = [];
  for (const key of SHAPE_KEYS) {
    for (const countType of ["flat", "curved", "vertices", "edges"]) questions.push(buildCount(key, countType));
  }
  return questions;
}

export function generateShapes3D(kind = null) {
  const mode = kind || pickOne(["count", "count", "everyday", "property"]);
  return pickOne(catalogShapes3D(mode));
}
