// Church lesson: "Christ-Centered Unity" (President Dieter F. Uchtdorf, Oct 2026).
// Hidden, unlinked page. Scripture text is verbatim from churchofjesuschrist.org.
// Uchtdorf lines are verbatim from the talk, under the heading each one appears in.

export const LESSON_SLUG = "pzdimczip3bd";

export type HeroQuote = { text: string; ref: string; about?: boolean };
// Each hero is one lesson section. uchtdorf.line is the exact wording spoken in that section's clip
// ("\n" marks a forced line break; "…" marks a short splice in the clip).
export type Hero = {
  id: string; name: string; role: string; takeaway: string; color: string; icon: string;
  quotes: HeroQuote[];
  uchtdorf: { section: string; line: string; clip: string };
};

export const HEROES: Hero[] = [
  {
    id: "moroni", name: "Captain Moroni", role: "United his people", takeaway: "Uniting his people", color: "#8cc8ff", icon: "moroni",
    quotes: [
      { text: "A man that did not delight in bloodshed;", ref: "Alma 48:11", about: true },
      { text: "If all men had been, and were, and ever would be, like unto Moroni,\nbehold, the very powers of hell would have been shaken forever.", ref: "Alma 48:17", about: true },
    ],
    uchtdorf: { section: "One in Christ", clip: "/audio/church-lesson/clip-1.mp3", line: "Throughout history, people have united over a variety of purposes. … Others unite around hobbies, professional interests, or even love for a favorite soccer team or brand of soft drink." },
  },
  {
    id: "alma", name: "Alma", role: "Hearts knit together", takeaway: "Knitting hearts together", color: "#7be0c3", icon: "alma",
    quotes: [
      { text: "Willing to bear one another’s burdens, that they may be light;", ref: "Mosiah 18:8" },
      { text: "Having their hearts knit together in unity and\nin love one towards another.", ref: "Mosiah 18:21" },
    ],
    uchtdorf: { section: "Baptism unites us", clip: "/audio/church-lesson/clip-2.mp3", line: "However, it is also a unifying one. It joins us to a worldwide community of Saints. Through baptism, we become not only covenant individuals but also part of a covenant people." },
  },
  {
    id: "nephi", name: "Nephi", role: "Invited everyone in", takeaway: "Inviting everyone in", color: "#ffd166", icon: "nephi",
    quotes: [{ text: "He inviteth them all to come unto him and partake of his goodness; and he denieth none that come unto him, black and white, bond and free, male and female; and he remembereth the heathen; and all are alike unto God, both Jew and Gentile.", ref: "2 Nephi 26:33" }],
    uchtdorf: { section: "Christ reaches out", clip: "/audio/church-lesson/clip-3.mp3", line: "He consistently reached out to those who would otherwise be shunned as outsiders. He touched lepers. He praised Gentiles for their faith. He used a Samaritan as an example of compassion. … And today He continues to invite all to come unto Him." },
  },
  {
    id: "ammon", name: "Ammon", role: "Loving his enemies", takeaway: "Loving his enemies", color: "#ffb26b", icon: "ammon",
    quotes: [{ text: "God is mindful of every people, whatsoever land they may be in;\nyea, he numbereth his people, and his bowels of mercy are over all the earth.", ref: "Alma 26:37" }],
    uchtdorf: { section: "Christ unites us", clip: "/audio/church-lesson/clip-4.mp3", line: "However, while Jesus Christ is reaching across worldly boundaries to unite Heavenly Father’s family,\nSatan is seeking to divide us." },
  },
  {
    id: "benjamin", name: "King Benjamin", role: "A king who served", takeaway: "Serving as a king", color: "#ff9a8a", icon: "benjamin",
    quotes: [
      { text: "When ye are in the service of your fellow beings ye are only in the service of your God.", ref: "Mosiah 2:17" },
      { text: "For behold, are we not all beggars?", ref: "Mosiah 4:19" },
    ],
    uchtdorf: { section: "Serving together", clip: "/audio/church-lesson/clip-5.mp3", line: "He gathered people from different walks of life and asked them to serve together in positions of trust. He ministered to the poor and rich alike." },
  },
  {
    id: "mormon", name: "Mormon", role: "Taught pure love", takeaway: "Teaching pure love", color: "#c8e87a", icon: "mormon",
    quotes: [
      { text: "Charity is the pure love of Christ, and it endureth forever;", ref: "Moroni 7:47" },
      { text: "There were no robbers, nor murderers, neither were there Lamanites, nor any manner of ‑ites; but they were in one, the children of Christ.", ref: "4 Nephi 1:17" },
    ],
    uchtdorf: { section: "Love unites us", clip: "/audio/church-lesson/clip-6.mp3", line: "In the Savior’s Church, it is not our political views, culture, or personal interests that unite us. It is our love for God and neighbor, God’s children. It is our commitment to our covenants with Jesus Christ and to His restored gospel. We are “one in Christ.”" },
  },
];

export const HERO_IDS = new Set(HEROES.map((h) => h.id));

// Prompt n belongs to section n (HEROES[n - 1]).
export type Prompt = { n: number; q: string; hint: string; maxWords: number };
export const PROMPTS: Prompt[] = [
  { n: 1, q: "Outside church, what instantly unites you with a stranger?", hint: "3–6 words", maxWords: 6 },
  { n: 2, q: "What small thing at church made you feel genuinely welcome?", hint: "3–6 words", maxWords: 6 },
  { n: 3, q: "Who is easiest to overlook in a busy ward?", hint: "3–6 words", maxWords: 6 },
  { n: 4, q: "What divides people fastest in our world right now?", hint: "1–4 words", maxWords: 4 },
  { n: 5, q: "One way you’ve seen someone in this ward quietly show up?", hint: "3–6 words", maxWords: 6 },
  { n: 6, q: "One small bridge you can build with someone this week?", hint: "3–6 words", maxWords: 6 },
];
export const PROMPT_COUNT = PROMPTS.length;
export const clampPrompt = (n: unknown) => { const v = Math.round(Number(n)); return Number.isFinite(v) ? Math.min(PROMPT_COUNT, Math.max(1, v)) : 1; };
// v5.4: stage 7 is the Closing (President Uchtdorf's testimony). Stages 1-6 are the sections.
export const CLOSING_STAGE = PROMPT_COUNT + 1;
export const CLOSING_CLIP = "/audio/church-lesson/clip-closing.mp3";
export const clampStage = (n: unknown) => { const v = Math.round(Number(n)); return Number.isFinite(v) ? Math.min(CLOSING_STAGE, Math.max(1, v)) : 1; };
// Verbatim closing passage spoken in the closing clip. "\n" marks a forced line break.
export const CLOSING_QUOTE = "There is something powerful, something empowering, about renewing covenants with God while surrounded by brothers and sisters who have made or are considering making the same covenants. The sacrament is a weekly reminder, a sacred reminder, that we are not alone. We have the Savior, and we have each other.\nWherever you are, I invite you to join the Christ-centered unity we are trying to build. It would be incomplete without you. Please, come and see, come and help, and come and belong.\nJesus promised, “Where two or three are gathered … in my name, there am I in the midst of them.” I testify that the more united in Christ we are and the more we desire to build bridges instead of walls,\nthe more our individual lives, our families, our communities, and our nations will experience God’s presence and supernal blessings.\nMay God bless us to unite in the Savior’s name and center our minds, hearts, and lives on Him.\nIn the name of Jesus Christ, amen.";
export const CLOSING_END_LINE = "We have the Savior,\nand we have each other.";
