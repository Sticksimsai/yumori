// The two Originals and their first seasons, written by hand: the story writer carries on from here.
// Two separate series. They live in different worlds, with different villains, and never turn up in each other's story.

import { LOOKS_2, PLANS_2, SIDE_2 } from "./season-two.mjs";

export const FOES = {
  hayato: { name: "Kanetsuki", look: "a gaunt, very tall old man in white funeral robes, a cracked bronze temple bell covering his head down to a thin mouth, both hands wrapped in thick bell rope" },
  sumire: { name: "Lord Hakushi", look: "a tall faceless nobleman in layered blank white robes and a smooth white mask with no features, long white gloves, everything he touches turning to empty white paper" },
};

export const ORIGINALS = {
  hayato: {
    name: "Hayato", world: "Nemuri City",
    look: "a lean, muscular young man of about twenty-two, warm brown skin, shaggy ash-white hair with a black streak, tired amber eyes with dark shadows under them, a long sleeveless charcoal coat with a torn hem and burnt-orange lining over a bandaged torso, loose black trousers, a rope belt with one small brass bell. His right hand and forearm are charred black with glowing ember cracks like cooling lava.",
    bio: "Drove out of Nemuri with my little sister, a rusty van and a map she drew. We're catching everybody's runaway dreams. Mostly she is.",
    bible: {
      want: "To break the bell that put his little sister Hina to sleep.",
      wound: "Hina is the only person his hand never burned. The night the bell rang she asked him for a story. He said five more minutes and went out to fight.",
      flaw: "He won't rest and won't be helped; he burns himself down and calls it strength.",
      theme: "Resting is not giving up.",
      fighting_style: "Bare fists. The embers in his right arm burn hotter the longer he stays awake; every hit spends a little of him.",
      speech: "Tired, dry, few words. Jokes when it hurts. Gentle only when he talks about Hina.",
    },
  },
  sumire: {
    name: "Sumire", world: "The Paper Market",
    look: "an adult woman in her late twenties, tall and elegant, dark violet hair in a sharp jaw-length bob with a white paper-crane hairpin, pale gold eyes, a small beauty mark under her left eye, plum lipstick, a high-collared black kimono-gown with a wide ivory sash, a heavy coat of layered black paper feathers over her shoulders, sleeves whose hems dissolve into liquid ink, black ink-brush crane tattoos on her hands. Small white paper cranes with a faint violet glow circle her.",
    bio: "I used to fold people's last memories into cranes. Now I'm snowed in at an inn where one of the guests is dead, and he's lovely company.",
    bible: {
      want: "To finish a thousand cranes and make one wish: to remember who she was.",
      wound: "The first memory she ever folded was her own. She no longer knows what was in it, or who.",
      flaw: "She decides what is best for everyone and never tells them, so she is always the villain of someone's story.",
      theme: "A memory only means something to the person it belongs to.",
      fighting_style: "Ink and paper: sleeves that pour into waves, storms of folded cranes, tattoos that lift off her skin.",
      speech: "Poised and teasing, answers questions with better questions. Goes very plain when she is frightened.",
    },
  },
};

export const PLANS = {
  hayato: {
    v: 3, title: { jp: "眠らない拳", en: "The Fist That Never Sleeps" }, place: "Nemuri: a rain-black city of ten thousand dark windows around one colossal bell tower",
    logline: "A pit fighter who can't sleep climbs a tower of champions to break the bell that put his sister, and half the city, under.",
    goal: "Reach the top of the tower and break the bell before the last toll of the year.", stakes: "At the last toll every sleeper in Nemuri stays asleep for good, Hina first.",
    antagonist: { ...FOES.hayato, rule: "Whoever hears his bell to its last toll falls asleep, and he takes the rest they would have had.", motive: "He has been awake for three hundred years. Other people's sleep is the only rest he gets." },
    twist: "The embers in Hayato's arm are the only thing keeping him awake, and the bell can't take a man who chooses to sleep.",
    beats: {
      origin: "He is walking through the night market when the bell rings. The whole street falls asleep around him, and he is the only one left standing.",
      quiet: "At dawn he sits by Hina's bed, reads her the story he owed her, and stops at the same page he always does.",
      encounter: "He reaches the belfry in a storm, runs at the bell and lands one punch. It rings, and it doesn't break.",
      flashback: "The night it happened: his burning hand rests on Hina's hair and doesn't burn her. She holds out her brass bell and asks for a story. Five more minutes, he says.",
      setback: "He meets the Bellkeeper face to face and loses. His arm goes dark.",
      training: "He has to learn the one thing he can't do: be still.",
      change: "He sleeps for the first time in a year, one hour. The embers climb to his shoulder and settle into the shape of a wing.",
      showdown: "The last toll of the year. He beats the bell by falling asleep on purpose and fighting Kanetsuki inside the dream.",
    },
    starts_believing: "If he stops fighting, he loses her.", ends_knowing: "He can only reach her by resting.",
    relationship: "Hina: from someone he fights for, to someone he finally sits down and listens to.",
    new_look: "the ember cracks climb to his shoulder and settle into the shape of a wing", ends_with: "Hina wakes. Nemuri dreams again, badly and out of practice, and something else woke up with it.",
  },
  sumire: {
    v: 3, title: { jp: "千羽目の鶴", en: "The Thousandth Crane" }, place: "The Paper Market: a lantern-lit night market on a black river of ink, where memories are bought and sold",
    logline: "A thief who folds last memories into paper cranes is one short of a wish, and a lord with no face is erasing every name she has saved.",
    goal: "Fold the thousandth crane before Lord Hakushi blanks the market.", stakes: "Everyone whose crane he blanks is forgotten, as if they had never lived.",
    antagonist: { ...FOES.sumire, rule: "Whatever his glove touches goes blank: a page, a name, a face.", motive: "He was forgotten once. If nobody is remembered, nobody can be left out." },
    twist: "The thousandth crane is the first one she ever folded: her own.",
    beats: {
      origin: "She folds a dying clockmaker's last memory and lets it fly. Nine hundred and ninety-nine.",
      quiet: "In her attic she reads the names on nine hundred and ninety-nine cranes aloud, so somebody has said them.",
      encounter: "Hakushi's masked Blanks close in on the ink bridge. She drowns them, and finds nothing behind the masks.",
      flashback: "The first crane: years ago, Sumire folds her own memory away, and forgets what was in it as the last crease closes.",
      setback: "The Blanks burn the attic. Six hundred cranes gone. She saves one, and it isn't hers.",
      training: "With no cranes left to throw, she learns to fight with the ink that is already under her skin.",
      change: "She writes the names she can still remember on her own hands; the tattoos turn from cranes into people.",
      showdown: "She has her thousandth crane in her hand. To beat Hakushi she has to unfold it instead of wishing on it.",
    },
    starts_believing: "People are safer not knowing what she has done for them.", ends_knowing: "Being remembered is worth more than being safe.",
    relationship: "The clockmaker's granddaughter: from someone she lied to, to the first person she tells the truth.",
    new_look: "the crane tattoos on her hands turn into rows of tiny handwritten names", ends_with: "No wish. She opens the attic windows and lets every surviving crane fly home.",
  },
};

/** What has aired: the site draws this and the writer continues from it. */
export const AIRED = {
  hayato: [
    ["origin", "stayed on his feet when the bell put a whole street to sleep"],
    ["quiet", "read Hina the story he owed her, and stopped at the same page"],
    ["encounter", "walked into the belfry in a storm and rang the bell with his fist"],
    ["flashback", "remembered the night Hina asked for a story and he said five more minutes"],
    ["setback", "met the Bellkeeper face to face and lost"],
    ["training", "sat still until a bell in his hand stopped ringing"],
    ["change", "slept for one hour, and woke with a wing burned into his arm"],
    ["showdown", "fell asleep on purpose and laid his hand on the bell inside the dream"],
    ["origin", "raced a whale made of night sky down the coast road"],
    ["quiet", "slept through lunch while Hina haggled for noodles"],
  ],
  sumire: [
    ["origin", "folded her nine hundred and ninety-ninth crane and let it fly"],
    ["quiet", "read all nine hundred and ninety-nine names aloud"],
    ["encounter", "drowned the Blanks on the ink bridge, and found nothing behind the masks"],
    ["flashback", "remembered folding her own memory, and not what was in it"],
    ["setback", "lost six hundred cranes in one night"],
    ["training", "learned to fight with the ink already under her skin"],
    ["change", "wrote every name she could remember on her own hands"],
    ["showdown", "unfolded her thousandth crane instead of wishing on it"],
    ["origin", "walked into the Shiranui Inn and asked about the guest in room seven"],
    ["quiet", "counted nine guests and ten bowls at breakfast"],
  ],
};

/** Raised when what ships with the site moves on, so a service that has only the older opening catches up once. */
export const OPENING = 5;

/** Where the story writer picks them up: season one told in full, and the first two episodes of season two. */
export function openingStory(id, at = new Date().toISOString()) {
  const log = AIRED[id].map(([kind, summary], i) => ({ ep: i + 1, kind, summary: `${ORIGINALS[id].name} ${summary}.`, at }));
  const one = PLANS[id], two = PLANS_2[id], order = ["origin", "quiet", "encounter", "flashback", "setback", "training", "change", "showdown"];
  return {
    opening: OPENING, beat: log.length, at, episodeAt: at, bible: ORIGINALS[id].bible, plans: { 0: one, 1: two }, titles: { 0: one.title, 1: two.title }, log,
    past: log.map(({ ep, kind, summary }) => ({ ep, kind, season: Math.floor((ep - 1) / 8), summary })),
    journey: [`Season 1 "${one.title.en}": ${one.logline} Ended: ${one.ends_with} Learned: ${one.ends_knowing}`],
    orders: { 0: order, 1: order }, styles: { 1: two.style }, looks: { 1: LOOKS_2[id] }, side: SIDE_2[id],
    bonds: {}, traits: [], forms: [],
    foes: [{ ...FOES[id], season: 0, firstEp: 3, lastEp: 8, met: 3, beaten: true }],
  };
}
