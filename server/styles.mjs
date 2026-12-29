// Every season has its own look and its own kind of story, so a new season is obvious at a glance.
//
// A season is still eight beats. What changes is how it is drawn (stills, manga pages, video), what they wear,
// and the genre the writer plans it in. A character never gets the same style twice until they have been through them all.

/** Season one, and anything made outside a season: the house look. */
export const HOUSE = "house";

export const STYLES = {
  house: { name: "Cinematic Night", jp: "夜", genre: "Action drama" },
  cel90: {
    name: "90s Cel", jp: "セル画", genre: "Road adventure",
    draw: "Hand-painted 1990s Japanese TV cel animation: painted cels over opaque gouache backgrounds with visible brush strokes, matte dusty colours, one hard-edged shadow tone plus flat black, a dark ink line of varying weight, long-limbed figures with narrow almond eyes, warm sun-faded palette of cream, brick red and sunset orange, fine film grain. Nothing glossy, nothing digital.",
    page: "a full-colour 1990s anime film-comic page: painted cel frames in clean rectangular panels with thin white gutters, matte dusty colour, film grain",
    story: "a road-trip adventure with a lot of comedy: a vehicle, an open road, a new stop and a new oddball problem each episode, daylight, food, bad luck and warmth. The threat is big and strange rather than evil. Clashes are chases, races and daft improvised plans, not duels.",
  },
  ink: {
    name: "Ink and One Red", jp: "墨", genre: "Ghost mystery",
    draw: "Living Japanese ink-wash painting: black sumi ink and brush on white paper, bold brush contours, dry-brush texture, ink-wash greys and large areas of untouched white paper. Strictly black, white and grey with exactly one colour, a flat vermilion red, used on one or two things only. Hair, clothes and backgrounds have no other colour at all.",
    page: "a brush-painted sumi-e manga page: black ink wash on white paper, loose brush panel borders, one single accent of vermilion red",
    story: "a slow-burning ghost mystery in one closed place: a question on the first night, clues, suspects who are not what they say, dread instead of gore, long silences. Clashes are confrontations and reveals: the right name spoken, a door opened, a trick turned back on its owner.",
  },
  watercolour: {
    name: "Watercolour", jp: "水彩", genre: "Coming home",
    draw: "Soft transparent watercolour animation: pale washes that bloom and bleed at the edges, visible paper grain, thin broken pencil line, lots of white, a palette of spring green, sky blue and blush, plein-air daylight. No black shadows, no glow effects.",
    page: "a full-colour watercolour manga page: airy borderless panels, pale washes, pencil line, paper grain",
    story: "a gentle human drama in a small place in daylight: a job, neighbours, a season of the year passing, an old debt between two people. Nobody is evil. Clashes are arguments, a storm, a race against the harvest or the tide.",
  },
  neon80: {
    name: "80s Space Tape", jp: "宇宙", genre: "Space opera",
    draw: "1980s science-fiction OVA cel animation: airbrushed skies and planets, dense mechanical detail, hard rim light in magenta and cyan, deep indigo shadows, big hair highlights, soft video-tape bleed and scanlines.",
    page: "a full-colour 1980s science-fiction anime magazine page: airbrushed panels, magenta and cyan rim light, mechanical detail",
    story: "a space opera: ships, stations, a crew with something to hide, a countdown. Scale is enormous and people are small in it. Clashes are ship manoeuvres, boarding actions and impossible jumps.",
  },
  woodblock: {
    name: "Woodblock", jp: "浮世絵", genre: "Old legend",
    draw: "Animated Japanese woodblock print: flat areas of Prussian blue, ochre and rust with visible wood grain and soft bokashi gradation, firm carved outlines, patterned waves, clouds and textiles, flattened perspective.",
    page: "a full-colour woodblock-print manga page: carved outlines, flat Prussian blue and ochre, wood grain, patterned borders",
    story: "a legend from centuries ago told like a folk tale: a province, a vow, a monster with a rule, a price. The world is before machines. Clashes are formal: a challenge, three exchanges, one decisive stroke.",
  },
  noir: {
    name: "Two-Colour Noir", jp: "影", genre: "Heist",
    draw: "Heavy graphic noir comic animation: solid black over half of every frame, clean constant outline, blocky faces half in shadow, only two colours, black and a flat mustard yellow, with bone white. No gradients, no gloss.",
    page: "a graphic noir comic page in solid black, bone white and flat mustard yellow, angular panels",
    story: "a heist: a target, a crew, a plan that is explained and then goes wrong, a double-cross. Quick wit, rain, rooftops, locked rooms. Clashes are close escapes and cons, won by being cleverer.",
  },
  papercut: {
    name: "Paper Theatre", jp: "切り絵", genre: "Dark fairy tale",
    draw: "Layered cut-paper theatre animation: every shape is cut from textured coloured paper, stacked in depth with real soft shadows between the layers, teal, plum and gold, light glowing through tissue paper, slightly jointed movement.",
    page: "a full-colour cut-paper manga page: layered paper silhouettes in teal, plum and gold, soft shadows between layers",
    story: "a dark fairy tale: a forest or a palace with rules nobody explains, a bargain, three tasks, a clever and polite monster. Clashes are riddles, bargains and escapes before midnight.",
  },
  pop: {
    name: "Bold Pop", jp: "熱血", genre: "Tournament",
    draw: "Flat bold pop-art anime: thick black outline, three or four pure flat colours, tomato red, sunshine yellow and sky blue, big halftone dots, strong poster shapes, stark white backgrounds. No gradients, no glow.",
    page: "a full-colour pop manga page: thick outlines, flat red, yellow and blue, big halftone dots, huge diagonal panels",
    story: "a tournament or a sport with simple rules, rounds, loud rivals who become friends, a team, a crowd and training that pays off. Clashes are matches with a score everyone can follow.",
  },
};

export const styleOf = (id) => STYLES[id] ?? STYLES.house;
/** The lines that go into every drawing prompt of a season with its own look; empty for the house look. */
export const drawnAs = (id) => (styleOf(id).draw ? `ART STYLE, for every part of every frame: ${styleOf(id).draw} The reference images show who the character is; redraw them completely in this style. ` : "");

/** What a style is called, for the site. */
export const card = (id) => { const { name, jp, genre } = styleOf(id); return { name, jp, genre }; };

/** A style this character has not had, and nobody else has right now if there is one left. */
export function pickStyle(seed, used = [], taken = []) {
  const all = Object.keys(STYLES).filter((k) => k !== HOUSE);
  const last = used.at(-1), fresh = all.filter((k) => !used.includes(k)), pool = fresh.length ? fresh : all.filter((k) => k !== last);
  const free = pool.filter((k) => !taken.includes(k)), from = free.length ? free : pool;
  return from[seed % from.length];
}
