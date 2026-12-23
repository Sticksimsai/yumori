// The world's big story, shared by every series: one mastermind behind it all.
//
// Alonsum pulls the threads. He pops in and out of the other series: one season he steers its villain, one season he
// infects a memory, one season he walks in himself, one season he is away. He gets stronger every season; at first nobody knows he is there, then heroes
// notice the same green threads in their own stories, then they join forces against him. How far that has gone
// (the "act") follows HIS season number, so the whole cast moves through it together. Both the season planner
// and the episode writer are given the part that concerns the character they are writing.

export const MASTERMIND = "alonsum";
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
    fighting_style: "Barely moves. Glowing green threads from his capsule steer other villains, rewrite memories, and turn allies against each other.",
    speech: "Calm, amused, short sentences. Never raises his voice. Speaks of people as pieces he has already moved.",
  },
};

/** What his threads can do, season by season. Each season adds to the last; past the list he takes powers from those he beats. */
export const POWER = [
  "one mind at a time: he can steer another villain through a single thread, or change one memory so its owner never notices",
  "several at once: a whole gang on his threads, or one false memory shared by a whole town",
  "stone, water and machines as well as people",
  "the powers of a fighter on his threads, used as his own",
  "threads that work without him being there: he can walk through someone's dream from the other side of the world",
  "sleepers: people he threaded years ago, who never knew, all wake up his",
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

/**
 * He pops in and out of everyone else's series. Each of their seasons he does one of these, or stays away, so he
 * is a threat that comes back rather than the villain of every arc. Where a character starts in the cycle differs.
 */
export const SHADOWS = {
  villain: {
    season: "He is steering this season's villain through a green thread. The villain has their own motive and thinks the plan is theirs; it is his. Pay it off at the finale: the thread goes slack and the villain is left not knowing why they did it.",
    setback: "The opponent fights with a glowing green thread at the back of their neck or wrist, and for one instant moves like a puppet.",
    showdown: "The hero sees the glowing green thread on the opponent, and what they do about the thread decides the fight.",
    fight: "A glowing green thread is visible on the opponent.",
  },
  absent: { season: "He is away this season: no threads, no hints, no mention of him." },
  memory: {
    season: "He has infected one of this character's memories. They spend the season acting on something that never happened (a betrayal, a promise, a death that was not their fault), and it turns them against someone who does not deserve it. Before the finale they find the detail that is wrong and learn what really happened.",
    flashback: "Show him rewriting the memory. First the moment as it really happened: somebody close to them saves them, keeps hold of them or takes a blow for them. Then a thin glowing green thread snaps to this character's temple, their eyes flash green and the light turns acid green. The very same moment happens again, wrong: the hand lets go, the friend turns away or strikes. Pull back to reveal him right behind it, winding the thread round his fingers, smiling. End on a hard cut to the present: they wake and lash out at the friend, who does not know why.",
    change: "They find the detail that proves the memory false, and the green thread snaps.",
  },
  visit: {
    season: "He walks into this season in person exactly once, at the setback, does one small thing that turns it against the hero, and leaves. The rest of the season is the hero living with it.",
    setback: "He steps in himself, unhurried, and turns the fight with one finger and one green thread, then walks away without looking back.",
  },
};
const CYCLE = ["villain", "memory", "absent", "visit"];
/** Where the first launched characters are in the cycle, so he is busy in all of their current seasons, each in his own way. */
const START = { baekryu: 2, kurayami: 3, letterbomb: 0, sento: 3 };
export const shadowFor = (c, season) => CYCLE[((START[c.id] ?? [...c.id].reduce((n, ch) => n + ch.codePointAt(0), 0)) + season) % CYCLE.length];
/** He is on screen himself in one beat of a "memory" or "visit" season, so he is drawn from his own key art. */
export function visitorFor(c, all, season, kind) {
  const him = mastermindIn(all);
  if (!him?.keyArtUrl || c.id === MASTERMIND) return null;
  const mode = shadowFor(c, season);
  return (mode === "memory" && kind === "flashback") || (mode === "visit" && kind === "setback") ? him : null;
}

const seasonOf = (c) => Math.floor((c?.story?.beat ?? 0) / 8);
export const mastermindIn = (all) => all.find((c) => c.id === MASTERMIND);

/** The part of the big story that concerns one character this season, or undefined if there is no mastermind yet. */
export function canonFor(c, all, { grand = false, season = seasonOf(c), kind } = {}) {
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
      // What he is doing in the other series right now, so his own episodes are the other side of theirs.
      hands_in: all.filter((o) => o.id !== MASTERMIND && !o.sample && o.story).map((o) => ({ o, n: seasonOf(o) })).filter(({ o, n }) => shadowFor(o, n) !== "absent")
        .map(({ o, n }) => ({ hero: o.name, how: SHADOWS[shadowFor(o, n)].season, their_villain: o.story.plans?.[n]?.antagonist?.name })),
      rules: [
        "His goals are a villain's goals. He is never redeemed and never becomes a hero.",
        "The antagonist field is whoever stands in his way this season: name Baek Ryu, Oni or another hero from the cast, with their real look, or one original resistance leader.",
        "Any other cast member in the scene is his target, his puppet or his enemy, never his friend.",
        "He ends every season stronger than he began it, even when a plan fails. Each season he gains the power in power_this_season, and the change beat shows it on him.",
        "He works through others: the villains of the other series (hands_in) and the memories he has changed. Show him doing it, so his episodes are the other side of theirs.",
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
    this_season: SHADOWS[shadowFor(c, season)].season,
    this_beat: SHADOWS[shadowFor(c, season)][kind],
    rules: [
      "He comes and goes: follow this_season exactly, and show him or his threads only where this_season or this_beat says so.",
      shadowFor(c, season) === "absent" ? undefined
        : level === 0 ? "Nobody in the story understands what the green threads are yet. If he is seen, they take him for a stranger or forget him the moment he is gone."
        : level === 1 ? "They have started to notice the same green threads, but do not know whose they are."
        : "They know it is him.",
      grand && level >= 2 ? "The grand showdown is fought against him, beside other heroes. He is not finally defeated: they stop his plan or hurt him, and he gets away stronger." : "He is never finally defeated in this series.",
      "It stays this character's own story: he is the shadow over it, not a replacement for it.",
    ].filter(Boolean),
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
 * 3) he pops in and out of the other series: his powers and bible follow, and every season under way is planned again.
 * Each step runs once. Returns true when something changed.
 */
export function applyCanon(store) {
  const c = store.characters.get(MASTERMIND);
  const done = store.meta.canon ?? 0;
  if (!c || done >= 3) return false;
  const s = c.story;
  if (done < 1) {
    const { bible, ...profile } = PROFILE;
    Object.assign(c, profile);
    const l = store.launches.get(c.launchId);
    if (l) Object.assign(l.character, profile);
    if (s) { s.bible = bible; s.plans = {}; }
  }
  if (s && done < 2) {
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
  if (s) s.bible = { ...s.bible, ...PROFILE.bible };
  store.meta.canon = 3;
  return true;
}
