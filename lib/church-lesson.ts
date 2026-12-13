// Church lesson: "Christ-Centered Unity" (President Dieter F. Uchtdorf, Oct 2026).
// Hidden, unlinked page. Scripture text is verbatim from churchofjesuschrist.org.
// Uchtdorf lines are verbatim from the talk, under the heading each one appears in.

export const LESSON_SLUG = "pzdimczip3bd";

export type HeroQuote = { text: string; ref: string; about?: boolean };
export type Hero = {
  id: string; name: string; role: string; takeaway: string; color: string; icon: string;
  quotes: HeroQuote[];
  uchtdorf: { section: string; line: string };
};

export const HEROES: Hero[] = [
  {
    id: "nephi", name: "Nephi", role: "Invited everyone in", takeaway: "Inviting everyone in", color: "#ffd166", icon: "nephi",
    quotes: [{ text: "He inviteth them all to come unto him and partake of his goodness; and he denieth none that come unto him, black and white, bond and free, male and female; and he remembereth the heathen; and all are alike unto God, both Jew and Gentile.", ref: "2 Nephi 26:33" }],
    uchtdorf: { section: "Jesus Christ Unites Us", line: "He consistently reached out to those who would otherwise be shunned as outsiders." },
  },
  {
    id: "benjamin", name: "King Benjamin", role: "A king who served", takeaway: "Serving as a king", color: "#ff9a8a", icon: "benjamin",
    quotes: [
      { text: "When ye are in the service of your fellow beings ye are only in the service of your God.", ref: "Mosiah 2:17" },
      { text: "For behold, are we not all beggars?", ref: "Mosiah 4:19" },
    ],
    uchtdorf: { section: "Jesus Christ Unites Us", line: "He gathered people from different walks of life and asked them to serve together in positions of trust. He ministered to the poor and rich alike." },
  },
  {
    id: "alma", name: "Alma", role: "Hearts knit together", takeaway: "Knitting hearts together", color: "#7be0c3", icon: "alma",
    quotes: [
      { text: "Willing to bear one another’s burdens, that they may be light;", ref: "Mosiah 18:8" },
      { text: "Having their hearts knit together in unity and in love one towards another.", ref: "Mosiah 18:21" },
    ],
    uchtdorf: { section: "Opening (Baptism)", line: "We desire to be part of a people who “bear one another’s burdens.”" },
  },
  {
    id: "ammon", name: "Ammon", role: "Loved his enemies", takeaway: "Loving his enemies", color: "#ffb26b", icon: "ammon",
    quotes: [{ text: "God is mindful of every people, whatsoever land they may be in; yea, he numbereth his people, and his bowels of mercy are over all the earth.", ref: "Alma 26:37" }],
    uchtdorf: { section: "Jesus Christ Unites Us", line: "While Jesus Christ is reaching across worldly boundaries to unite Heavenly Father’s family, Satan is seeking to divide us." },
  },
  {
    id: "moroni", name: "Captain Moroni", role: "United his people", takeaway: "Uniting his people", color: "#8cc8ff", icon: "moroni",
    quotes: [
      { text: "A man that did not delight in bloodshed;", ref: "Alma 48:11", about: true },
      { text: "If all men had been, and were, and ever would be, like unto Moroni, behold, the very powers of hell would have been shaken forever.", ref: "Alma 48:17", about: true },
    ],
    uchtdorf: { section: "The Unity Jesus Christ Offers", line: "When we try to be a little more patient, a little kinder, more forgiving, more helpful, more neighborly, there will be less room for pride or judgmental attitudes or contention." },
  },
  {
    id: "mormon", name: "Mormon", role: "Taught pure love", takeaway: "Teaching pure love", color: "#c8e87a", icon: "mormon",
    quotes: [
      { text: "Charity is the pure love of Christ, and it endureth forever;", ref: "Moroni 7:47" },
      { text: "There were no robbers, nor murderers, neither were there Lamanites, nor any manner of -ites; but they were in one, the children of Christ.", ref: "4 Nephi 1:17" },
    ],
    uchtdorf: { section: "The Unity Jesus Christ Offers", line: "For the next 200 years, the love of God replaced contention, and bitter enemies became “one”—they became “the children of Christ.”" },
  },
];

export const HERO_IDS = new Set(HEROES.map((h) => h.id));

export type Prompt = { n: number; q: string; hint: string; maxWords: number };
export const PROMPTS: Prompt[] = [
  { n: 1, q: "What outside church instantly unites you with a stranger?", hint: "3–6 words", maxWords: 6 },
  { n: 2, q: "What almost connected, but didn’t?", hint: "3–6 words", maxWords: 6 },
  { n: 3, q: "What helped you feel truly seen at church?", hint: "3–6 words", maxWords: 6 },
  { n: 4, q: "One word for taking the sacrament together?", hint: "1–3 words", maxWords: 3 },
  { n: 5, q: "One small bridge I can build this week?", hint: "3–6 words", maxWords: 6 },
  { n: 6, q: "What makes it hardest to build a bridge?", hint: "3–6 words", maxWords: 6 },
  { n: 7, q: "One word you want to carry out of class today?", hint: "1–3 words", maxWords: 3 },
];
export const PROMPT_COUNT = PROMPTS.length;
export const clampPrompt = (n: unknown) => { const v = Math.round(Number(n)); return Number.isFinite(v) ? Math.min(PROMPT_COUNT, Math.max(1, v)) : 1; };
