// Season two, episodes two to eight, and the pictures posted in between, written out in full.
// These air as they are: the story writer is only asked again when season three starts.
const say = (speaker, shot, jp, en) => ({ speaker, shot, jp, en });
const HINA = { name: "Hina", look: "Hayato's little sister, a small girl of about eight with a white chin-length bob, pale skin, grey-green eyes, an oversized yellow raincoat" };
const SUNDAY = { name: "Mister Sunday", look: "a cheerful, very round man in a mustard-yellow suit and straw boater hat, tiny round sunglasses, a waxed moustache" };
const LADY = { name: "The Landlady", look: "a small, very upright old woman in a plain black kimono, white hair in a tight bun, a ring of iron keys at her belt, a paper lantern held in front of half her face" };
const REN = { name: "Ren", look: "a polite pale young man of about twenty with neat black hair and round glasses, a plain grey guest kimono" };

export const SCRIPT = {
  hayato: {
    beats: {
      quiet: { setting: "roadside noodle stand, noon", others: [HINA], shots: ["Noon at a tiny roadside noodle stand. The cream camper van stands with its bonnet up, steaming. In front, Hayato sleeps upright in a folding chair, mouth open, sunglasses crooked, while Hina in her yellow raincoat haggles over two bowls of noodles with the cook."],
        caption: "van overheated. so did I. Hina says I snored through lunch and she got us extra noodles. いい日だ", summary: "slept through lunch while Hina haggled for noodles" },
      encounter: { setting: "lonely seaside petrol station, late afternoon", foe: SUNDAY, others: [HINA], shots: [
        "Late afternoon at a lonely seaside petrol station. Hayato fills the cream camper van. A spotless white ice-cream truck rolls in beside it, shelves of softly glowing glass bottles behind its window.",
        "Mister Sunday hops down and tips his straw hat with a huge smile, holding up one glass bottle with a tiny glowing carousel turning inside it.",
        "Hayato looks from the bottle to the sky, where the starry whale drifts past, and quietly steps in front of Hina.",
        "Mister Sunday winks, climbs back in and drives off. Hayato watches the truck go, the petrol pump still in his hand."],
        lines: [say("hayato", 3, "売り物じゃない。", "She's not for sale.")], sound: "petrol pump, a slow ice-cream truck jingle, gulls, warm bass guitar",
        caption: "a man in a yellow suit offered me good money for the whale. 売り物じゃない. don't tell strangers what you dreamed about", summary: "refused to sell the whale to a man who bottles dreams" },
      flashback: { setting: "inside the van at night, rain", others: [HINA], shots: [
        "Night, rain on the camper van roof. Inside by a small lamp, Hina draws on the fogged window with one finger: a boy sitting beside a bed with a book.",
        "The drawing seems to come alive on the glass in soft light: the boy turns a page, and small birds and boats rise from the book and drift around the sleeping girl.",
        "Back in the van, Hayato looks at the drawing, then hides his face under his jacket collar, shoulders shaking once. Hina leans against his arm."],
        lines: [say("hayato", 3, "……聞こえてたのか。", "...You could hear me.")], sound: "rain on a metal roof, a quiet music box, one soft guitar",
        caption: "she told me she heard every story I read her. all year. even the bad voices. …聞こえてたのか", summary: "learned Hina had heard every story he read while she slept" },
      setback: { setting: "beach fair at night", foe: SUNDAY, others: [HINA], shots: [
        "A beach fair at night, lanterns and food stalls, Hayato relaxed for once, laughing and talking with his hands to a small crowd.",
        "Close on Mister Sunday at the edge of the crowd, listening, corking a glass bottle as something small and bright slips inside.",
        "The camper van with its side door open and an empty butterfly net on the ground. Hina stands in the sand, looking up at her brother.",
        "Large silent panel: the white ice-cream truck driving away along the dark shore, eleven bottles glowing in its back window, Hayato tiny behind it."],
        caption: "I got comfortable. talked too much. he heard eleven dreams' names from me and drove off with all of them. ごめん、ヒナ", summary: "talked too freely and lost eleven dreams to Mister Sunday" },
      training: { setting: "a grassy cliff top, morning to dusk", others: [HINA], shots: [
        "Morning on a grassy cliff top. Hayato lunges with a butterfly net at a small glowing paper-kite dream and falls flat on his face. Hina, on the van roof, shakes her head.",
        "Midday. He sprints, leaps and misses again. The little dream sits down on his head.",
        "Afternoon. Hina shows him how: she bows politely and holds out an open hand. He copies her stiffly, embarrassed.",
        "Dusk. He sits still in the grass, palm open. The small glowing kite drifts down and settles on his hand, and he grins like a boy."],
        lines: [say("hayato", 3, "……お邪魔します。", "...Pardon the intrusion.")], sound: "wind, grass, a comic slide whistle, bright city-pop guitar",
        caption: "turns out you don't catch a dream. you ask nicely. took me nine hours and my face. もう一回", summary: "learned to catch a dream by asking politely" },
      change: { setting: "the van roof at first light", shots: ["First light on the roof of the cream camper van above the sea. Hayato sits with his sleeve pushed up, looking in wonder at his right forearm: the falcon wing mark has turned from charcoal to bright sky blue, small white clouds drifting inside it, a tiny kite dream asleep there."],
        caption: "a little one asked if it could stay. so there's sky on my arm now. it doesn't hurt anymore. 空だ", summary: "let a small dream live in the wing on his arm, and it turned to sky", newLook: "the falcon wing on his right forearm is bright sky blue with small white clouds drifting in it" },
      showdown: { setting: "a mountain road at sunrise", foe: SUNDAY, others: [HINA], shots: [
        "Sunrise on a winding mountain road. The rusty camper van chases the white ice-cream truck through the bends, glowing bottles rattling in the truck's window.",
        "Hayato leans out of the van beside the truck, wind in his hair, and calmly begins to tell a bedtime story to Mister Sunday at the wheel.",
        "Mister Sunday's eyes droop, his smile softens, and the truck rolls gently to a stop in a meadow of tall grass. The corks pop one by one.",
        "Dozens of small bright dreams pour up into the morning sky around the giant starry whale. Hayato and Hina watch from the van roof while Mister Sunday sleeps, smiling."],
        lines: [say("hayato", 2, "昔々、眠れない男がいた。", "Once there was a man who couldn't sleep.")], sound: "engines, rattling glass, corks popping, a triumphant sunny brass and guitar theme",
        caption: "didn't lay a finger on him. told him a story and he slept like a baby. first dream of his own, too. おやすみ", summary: "beat Mister Sunday with a bedtime story and set every dream free" },
    },
    side: [
      { setting: "van dashboard, morning", others: [HINA], shots: ["Inside the camper van in bright morning light: Hina holds a huge hand-drawn paper map upside down across the dashboard, pointing firmly the wrong way, while Hayato drives with a patient half smile."], caption: "navigator says left. left is the sea", summary: "drove where Hina's upside-down map told him" },
      { setting: "a tiny laundrette at night", shots: ["Night in a tiny coin laundrette. Hayato in a white T-shirt sits on a washing machine, watching his red racing jacket go round with one small glowing fish-shaped dream swimming inside the drum."], caption: "something got in the wash. it seems happy. I'll wait", summary: "found a dream swimming in the washing machine" },
      { setting: "empty beach, midday", shots: ["Midday on an empty beach. Hayato is buried up to his neck in sand, asleep in his sunglasses, a perfect sandcastle bell tower built beside his head and small footprints leading away."], caption: "five minutes, I said. 五分だけ", summary: "fell asleep on the beach and was buried in sand" },
      { setting: "roadside shrine in rain", shots: ["Heavy warm rain on a green roadside. Hayato runs, laughing, holding his red jacket over a tiny glowing deer-shaped dream to keep it dry, the camper van's lights on ahead."], caption: "they melt in the rain. so we ran", summary: "carried a small dream through the rain" },
    ],
  },
  sumire: {
    beats: {
      quiet: { setting: "the inn's dining room, morning", shots: ["Morning in the inn's long dining room. Sumire sits very straight at a low table among eight silent guests drawn in grey wash. Everyone has a black bowl. One extra bowl, vermilion red, steams at an empty place beside her, and nobody looks at it."],
        caption: "nine of us at breakfast. ten bowls. when I ask who the tenth is for, everybody admires the snow. 面白いわね", summary: "counted nine guests and ten bowls at breakfast" },
      encounter: { setting: "room seven, evening", others: [REN], shots: [
        "Evening. The paper door marked with a single vermilion number slides open by itself. Inside, a polite young man in round glasses kneels beside a steaming teapot.",
        "Sumire sits down opposite him. He pours her tea with great care. In the lamplight she looks at the wall: only one shadow, hers.",
        "Close on her face, calm and kind, not letting it show. The young man smiles, glad to have company.",
        "Wide view: two people at tea in a small white room, snow falling past the window, one shadow on the floor."],
        lines: [say("sumire", 3, "いいお茶ね。", "This is very good tea.")], sound: "pouring tea, wind, one shamisen note, silence",
        caption: "had tea with the gentleman in room seven. charming. well read. no shadow. I don't think anybody's told him. いいお茶だった", summary: "had tea with a guest who cast no shadow" },
      flashback: { setting: "the same inn, years ago", shots: [
        "Pale and washed out like old ink: a small girl's hand draws a paper crane in the steam on an inn window.",
        "Beside it a second, smaller hand adds a crooked crane of its own. Two children's reflections, faces blurred by the steam.",
        "Now: grown Sumire stands at the same window. She breathes on the glass, and both old cranes appear again."],
        lines: [say("sumire", 3, "……二羽?", "...Two of them?")], sound: "a child humming, wind, one held flute note",
        caption: "breathed on a window and two cranes came up in the steam. one of them is my handwriting. I've never been here before. …たぶん", summary: "found her own childhood drawing on the inn's window" },
      setback: { setting: "the entrance hall, midnight, then morning", foe: LADY, shots: [
        "Midnight in the entrance hall. Sumire points her closed vermilion umbrella at a startled stout merchant while the other guests draw back.",
        "Close on the Landlady behind her paper lantern, one eye showing, a small patient smile, turning a page of a thick register.",
        "Morning. Sumire stands before a bare plaster wall where the merchant's door used to be.",
        "Large silent panel: the endless corridor, one door fewer, Sumire small in the middle of it, snow blowing over the floor."],
        caption: "I accused the wrong man in front of everybody. this morning his room isn't there. it never was, they say. 間違えた", summary: "accused the wrong guest, and by morning his room had never existed" },
      training: { setting: "the inn's corridors over several nights", shots: [
        "First night. Sumire walks the dark corridor with a candle. A floorboard shrieks and every silhouette behind the paper doors sits up.",
        "Second night. Barefoot, she tests each board with the tip of her red umbrella and marks the quiet ones with a dot of ink.",
        "Third night. She crosses the whole corridor in silence, white coat drifting, past rows of sleeping shadows.",
        "She stops at one door and holds the candle close. The sleeper inside casts no shadow at all. She smiles and makes a small red mark on the frame."],
        lines: [say("sumire", 4, "見つけた。", "Found you.")], sound: "creaking wood, a held breath, soft taiko, candle flutter",
        caption: "three nights learning which floorboards tell on you. the inn talks if you're quiet enough. 見つけた", summary: "learned to walk the inn in silence and found who has no shadow" },
      change: { setting: "the Landlady's office, before dawn", shots: ["Before dawn in a small office of ledgers. Sumire kneels over a huge open register with a torn edge, holding one loose page. She looks at her raised left palm: every other name has faded from her skin and a single brushed vermilion mark remains."],
        caption: "my name's in the register. eleven years ago. my handwriting. room seven. so I took the page. 私だったのね", summary: "found her own name in the register, eleven years old", newLook: "the rows of names on her hands are gone; a single vermilion brush mark remains on her left palm" },
      showdown: { setting: "the entrance hall, last night of the snow", foe: LADY, others: [REN], shots: [
        "The entrance hall, all the guests standing in a half circle. Sumire walks slowly before them, umbrella in hand, and stops in front of the Landlady.",
        "She holds up the torn page. The lantern in the Landlady's hand flickers and, for the first time, shows her whole face, old and lonely.",
        "One after another the grey guests bow to Sumire and dissolve into falling snow, until only the young man in glasses is left. He looks at her and knows her.",
        "The great front door opens on bright white morning. Sumire opens her vermilion umbrella and steps out into the light with a single red paper crane in her hand."],
        lines: [say("sumire", 1, "犯人は、この宿よ。", "The culprit is this inn.")], sound: "a crackling lantern, taiko, then wind dropping to complete quiet",
        caption: "nobody was murdered. they were just never let go. I signed us both out. お兄ちゃん、帰ろう", summary: "solved the mystery of room seven and signed every guest out" },
    },
    side: [
      { setting: "outdoor hot spring in snow, night", shots: ["Night, the inn's stone garden in heavy snow. Sumire crouches under her vermilion umbrella, studying one line of footprints that starts in the middle of untouched snow and leads towards the house."], caption: "footprints. they only go in", summary: "found footprints that only lead towards the inn" },
      { setting: "the inn's staircase", shots: ["Sumire sits halfway up a steep dark staircase with a notebook, brush in hand, drawing a map of the inn. In the drawing there are nine stairs. Behind her in the dark there are plainly more."], caption: "nine stairs yesterday. I counted eleven just now. I'm not going back to count again", summary: "counted the stairs twice and got two answers" },
      { setting: "the inn's kitchen, late", shots: ["Late night in a big old kitchen. Sumire, sleeves tied back, calmly eats a rice ball while every copper pan on the wall behind her swings by itself."], caption: "being haunted is no reason to skip supper", summary: "ate supper while the kitchen rattled by itself" },
      { setting: "the corridor telephone, dusk", shots: ["Dusk. An old wall telephone in a dark corridor, its cord cut and hanging. Sumire holds the receiver to her ear anyway, listening, eyebrows slightly raised."], caption: "the line's been cut for years. somebody just asked me how the weather is", summary: "answered a telephone with a cut cord" },
    ],
  },
};
