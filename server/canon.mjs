// The world's big story, shared by every series: one mastermind behind it all.
//
// Alonsum pulls the threads. He gets stronger every season; at first nobody knows he is there, then heroes
// notice the same green threads in their own stories, then they join forces against him. How far that has gone
// (the "act") follows HIS season number, so the whole cast moves through it together. Both the season planner
// and the episode writer are given the part that concerns the character they are writing.

export const MASTERMIND = "alonsum2";
/** The two who have already cut his threads once. */
const BROTHERS = ["baekryu", "oni"];

const LAST_ORDER = "Years ago he used his threads to make a boy, Oni, carry his brother Baek Ryu out of a burning house; their mother had begged him to save them. Later he took over Baek's right arm and ordered him to kill Oni. The brothers answered with their old signal, two taps meaning I'm here, and cut every thread. They took his capsule. He had a second one.";

export const PROFILE = {
  kanji: "糸",
  world: "Red Gate Forest",
  bio: "The puppetmaster. Every thread leads back to me.",
  bible: {
    want: "Every living thing in the world on his threads, moving as one, with nobody left to disobey.",
    wound: "The only two people he ever saved were the first to cut his threads.",
    flaw: "He cannot understand anyone who gives something up for someone else.",
    theme: "Control against trust.",
    fighting_style: "Barely moves. Glowing green threads from his capsule turn opponents, allies and the ground itself against the one he is fighting.",
    speech: "Calm, amused, short sentences. Never raises his voice. Speaks of people as pieces he has already moved.",
  },
};

/** What his threads can do, season by season. Each season adds to the last; past the list he takes powers from those he beats. */
export const POWER = [
  "one person at a time, through a single thread",
  "a whole crowd at once, each on their own thread",
  "stone, water and machines as well as people",
  "the powers of a fighter on his threads, used as his own",
  "threads that work from another place entirely, without him being there",
  "memories: he can thread a person's past and change what they believe happened",
];
export const powerAt = (season) => POWER[season] ?? `everything before, plus one new power taken from the strongest hero he beat last season (level ${season + 1})`;

/** How much the heroes know, by his season (counted from 0). Every third finale is a grand showdown. */
export function actFor(season) {
  if (season <= 0) return { name: "The hidden hand", heroes: "Nobody knows he is behind anything. Only Baek Ryu and Oni have ever faced him, and they believe it ended there." };
  if (season === 1) return { name: "The same green thread", heroes: "Heroes in different places find the same glowing green thread on the people they fight. Nobody has put it together yet." };
  if (season === 2) return { name: "The first alliance", heroes: "Baek Ryu and Oni realise he is back and warn the others. The first few heroes join forces. They fight him together, and he is too strong: they lose, but they hurt him." };
  if (season < 5) return { name: "The alliance grows", heroes: "Rivals put their grudges aside to stand against him. He answers by turning one of their own on his threads, so trust inside the alliance is tested." };
  if (season === 5) return { name: "Everyone against him", heroes: "The whole cast fights him as one. They break something he cannot replace, but he escapes, changed and stronger." };
  return { name: "War on the puppetmaster", heroes: "The alliance hunts him openly. Each time they find a way to beat what he could do last season, and he has already gone past it." };
}

const seasonOf = (c) => Math.floor((c?.story?.beat ?? 0) / 8);
export const mastermindIn = (all) => all.find((c) => c.id === MASTERMIND);

/** The part of the big story that concerns one character this season, or undefined if there is no mastermind yet. */
export function canonFor(c, all, { grand = false } = {}) {
  const him = mastermindIn(all);
  if (!him) return undefined;
  const level = seasonOf(him), act = actFor(level);
  if (c.id === MASTERMIND) {
    return {
      role: "This character is the MASTERMIND and main villain of the whole world, and this series is told from his side.",
      past: LAST_ORDER,
      act: act.name, heroes: act.heroes,
      power_this_season: powerAt(level),
      power_last_season: level ? powerAt(level - 1) : undefined,
      rules: [
        "His goals are a villain's goals. He is never redeemed and never becomes a hero.",
        "The antagonist field is whoever stands in his way this season: name Baek Ryu, Oni or another hero from the cast, with their real look, or one original resistance leader.",
        "Any other cast member in the scene is his target, his puppet or his enemy, never his friend.",
        "He ends every season stronger than he began it, even when a plan fails. Each season he gains the power in power_this_season, and the change beat shows it on him.",
        "The setback is a real crack in his control. The training beat is him mastering the new power. The flashback shows how he came to pull the threads.",
        "He keeps his cap, white-framed sunglasses, long silver hair and the capsule on its chain through every change.",
        grand ? "GRAND SHOWDOWN: heroes attack him together and nearly win; at the low point he draws on the new power and turns the battle. He is still standing at the end." : "At the finale he gets what he came for, or loses the battle and gains the power anyway.",
      ],
    };
  }
  const met = BROTHERS.includes(c.id);
  return {
    mastermind: { name: him.name, look: him.look, power: powerAt(level) },
    act: act.name, heroes: act.heroes,
    past_with_him: met ? LAST_ORDER : undefined,
    rules: [
      level === 0
        ? "At most one small sign of him this season, never explained: a green thread caught on someone, an enemy who moves like a puppet. Do not name or show him."
        : level === 1
          ? "Someone they fight this season is on his green threads. They find the thread. He is not seen."
          : "He is the power behind this season's trouble. Working with another hero from the cast against him should move forward this season.",
      grand && level >= 2 ? "The grand showdown is fought against him, beside other heroes. He is not finally defeated: they stop his plan or hurt him, and he gets away stronger." : "He is never finally defeated in this series.",
      "It stays this character's own story: he is the shadow over it, not a replacement for it.",
    ],
  };
}

/** Whether this grand finale is fought against the mastermind himself. */
export const facesMastermind = (c, all, grand) => { const him = mastermindIn(all); return grand && him?.keyArtUrl && c.id !== MASTERMIND && seasonOf(him) >= 2 ? him : null; };

/** Who may share a scene. His scenes go to the brothers first; in anyone else's series he is never the partner, because he is not an ally. */
export function partnersFor(c, others) {
  if (c.id !== MASTERMIND) return others.filter((o) => o.id !== MASTERMIND);
  const first = seasonOf(c) === 0 ? others.filter((o) => BROTHERS.includes(o.id)) : [];
  return first.length ? first : others;
}

/** Posts kept off the site: Alonsum's opening scene was made twice, and this is the spare take. */
export const RETIRED_POSTS = ["9e0571be-8f9e-4708-a279-5f5a45d96055"];

/**
 * Set the mastermind up: 1) his profile, and a first season planned under these rules in place of the one he
 * was given at launch; 2) undo the doubled opening scene, which had skipped his next beat, and plan again.
 * Each step runs once. Returns true when something changed.
 */
export function applyCanon(store) {
  const c = store.characters.get(MASTERMIND);
  const done = store.meta.canon ?? 0;
  if (!c || done >= 2) return false;
  const s = c.story;
  if (done < 1) {
    const { bible, ...profile } = PROFILE;
    Object.assign(c, profile);
    const l = store.launches.get(c.launchId);
    if (l) Object.assign(l.character, profile);
    if (s) { s.bible = bible; s.plans = {}; }
  }
  if (s) {
    const origins = (s.past ?? []).filter((e) => e.kind === "origin" && !e.season);
    if (s.beat === 2 && origins.length === 2) {
      const lastOnly = (list) => { const i = list.findIndex((e) => e.kind === "origin"); return list.filter((_, k) => k !== i); };
      s.beat = 1;
      s.past = lastOnly(s.past);
      s.log = lastOnly(s.log ?? []);
    }
    // Opponents from the plan that was replaced never appear again.
    s.foes = (s.foes ?? []).filter((f) => f.name !== "Miravel Hush");
    if (!s.plans?.[0]?.logline) s.plans = {};
  }
  store.meta.canon = 2;
  return true;
}
