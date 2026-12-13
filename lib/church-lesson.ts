// Church lesson: "Christ-Centered Unity" (President Dieter F. Uchtdorf, Oct 2026).
// Hidden, unlinked page. Scripture text is verbatim from churchofjesuschrist.org.

export const LESSON_SLUG = "pzdimczip3bd";

export type HeroQuote = { text: string; ref: string; about?: boolean };
export type Hero = { id: string; name: string; role: string; color: string; icon: string; quotes: HeroQuote[]; tieIn: string };

export const HEROES: Hero[] = [
  {
    id: "nephi", name: "Nephi", role: "Invites everyone in", color: "#2f6f9f", icon: "path",
    quotes: [
      { text: "He inviteth them all to come unto him and partake of his goodness; and he denieth none that come unto him, black and white, bond and free, male and female; and he remembereth the heathen; and all are alike unto God, both Jew and Gentile.", ref: "2 Nephi 26:33" },
    ],
    tieIn: "Christ’s invitation has no outsiders. When He is the center, nobody is left on the edge.",
  },
  {
    id: "benjamin", name: "King Benjamin", role: "A king who served", color: "#9a6a1f", icon: "crown",
    quotes: [
      { text: "When ye are in the service of your fellow beings ye are only in the service of your God.", ref: "Mosiah 2:17" },
      { text: "For behold, are we not all beggars?", ref: "Mosiah 4:19" },
    ],
    tieIn: "We all depend on the same God, which makes every difference between us small.",
  },
  {
    id: "alma", name: "Alma", role: "Hearts knit together", color: "#2e7d6b", icon: "water",
    quotes: [
      { text: "Willing to bear one another’s burdens, that they may be light;", ref: "Mosiah 18:8" },
      { text: "Having their hearts knit together in unity and in love one towards another.", ref: "Mosiah 18:21" },
    ],
    tieIn: "Covenants with Christ don’t just connect us to Him. They knit us to each other.",
  },
  {
    id: "ammon", name: "Ammon", role: "Loved his enemies", color: "#b5532f", icon: "heart",
    quotes: [
      { text: "God is mindful of every people, whatsoever land they may be in; yea, he numbereth his people, and his bowels of mercy are over all the earth.", ref: "Alma 26:37" },
    ],
    tieIn: "Ammon crossed into enemy land as a servant and saw hearts, not labels.",
  },
  {
    id: "abish", name: "Abish", role: "Quiet bridge builder", color: "#8a4f9e", icon: "hand",
    quotes: [
      { text: "She ran forth from house to house, making it known unto the people.", ref: "Alma 19:17", about: true },
      { text: "She went and took the queen by the hand, that perhaps she might raise her from the ground.", ref: "Alma 19:29", about: true },
    ],
    tieIn: "One faithful woman reached across a divided crowd and took someone by the hand.",
  },
  {
    id: "moroni", name: "Captain Moroni", role: "United his people", color: "#3d5a8a", icon: "banner",
    quotes: [
      { text: "A man that did not delight in bloodshed;", ref: "Alma 48:11", about: true },
      { text: "If all men had been, and were, and ever would be, like unto Moroni, behold, the very powers of hell would have been shaken forever.", ref: "Alma 48:17", about: true },
    ],
    tieIn: "He rallied people around what matters most, and the adversary lost his grip.",
  },
  {
    id: "abinadi", name: "Abinadi", role: "Stood alone for Christ", color: "#a33b3b", icon: "flame",
    quotes: [
      { text: "He is the light and the life of the world; yea, a light that is endless, that can never be darkened;", ref: "Mosiah 16:9" },
    ],
    tieIn: "Even when isolated, his attention stayed riveted on Christ, the light no division can darken.",
  },
  {
    id: "mormon", name: "Mormon", role: "Taught pure love", color: "#5b6b2f", icon: "book",
    quotes: [
      { text: "Charity is the pure love of Christ, and it endureth forever;", ref: "Moroni 7:47" },
      { text: "There were no robbers, nor murderers, neither were there Lamanites, nor any manner of -ites; but they were in one, the children of Christ.", ref: "4 Nephi 1:17" },
    ],
    tieIn: "When the love of Christ filled their hearts, every “-ite” label disappeared.",
  },
];

export const HERO_IDS = new Set(HEROES.map((h) => h.id));
