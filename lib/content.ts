// All user-facing copy and catalogue data lives here, out of components,
// so additional languages can be added later (PRD: English only at launch,
// all text translatable from day one).

export type Destination = {
  id: string;
  name: string;
  stampName: string;
  gamesLabel: string;
  intro: string;
  pin: { x: number; y: number; labelSide: "left" | "right" };
  art: "west-africa" | "philippines" | "india" | "korea";
};

export const destinations: Destination[] = [
  {
    id: "west-africa",
    name: "Nigeria & Ghana",
    stampName: "West Africa",
    gamesLabel: "Mancala & Oware",
    intro: "Our flagship stamp. Sow, capture, and count your way through Oware, the mancala game at the heart of West African play.",
    pin: { x: 46.5, y: 52, labelSide: "left" },
    art: "west-africa",
  },
  {
    id: "philippines",
    name: "Philippines",
    stampName: "Philippines",
    gamesLabel: "Sungka & more",
    intro: "Sungka brings the mancala family to the islands — shells, strategy, and a guessing game made for lively rooms.",
    pin: { x: 78.5, y: 52, labelSide: "right" },
    art: "philippines",
  },
  {
    id: "india",
    name: "India",
    stampName: "India",
    gamesLabel: "Pachisi & more",
    intro: "Race your pawns home in Pachisi, climb (and slide) in Snakes & Ladders, and act it out in Dumb Charades.",
    pin: { x: 68.5, y: 44, labelSide: "right" },
    art: "india",
  },
  {
    id: "south-korea",
    name: "South Korea",
    stampName: "South Korea",
    gamesLabel: "Yut Nori & more",
    intro: "Throw the yut sticks, ride the shortcuts, and chase your friends around the board in this bonus stamp.",
    pin: { x: 81.5, y: 36, labelSide: "right" },
    art: "korea",
  },
];

export type Game = {
  id: string;
  name: string;
  destination: string;
  blurb: string;
  players: string;
  icon: "oware" | "sungka" | "pachisi" | "yut" | "snakes" | "charades";
  flagship?: boolean;
  href?: string;
};

export const games: Game[] = [
  { id: "oware", name: "Oware", destination: "Nigeria & Ghana", blurb: "Sow seeds, plan captures, out-count your opponent.", players: "2 players · Bot or friend", icon: "oware", flagship: true },
  { id: "sungka", name: "Sungka", destination: "Philippines", blurb: "Shells in motion — keep your turn alive, fill your store.", players: "2 players · Bot or friend", icon: "sungka" },
  { id: "pachisi", name: "Pachisi", destination: "India", blurb: "The cross-and-circle race that inspired Ludo.", players: "2–4 players · Private rooms", icon: "pachisi" },
  { id: "yut-nori", name: "Yut Nori", destination: "South Korea", blurb: "Throw four sticks, take the shortcut, catch your rivals.", players: "2–4 players · Teams welcome", icon: "yut" },
  { id: "snakes-and-ladders", name: "Snakes & Ladders", destination: "India", blurb: "Climb fast, slide faster. A first stamp for young travellers.", players: "2–4 players · Async turns", icon: "snakes" },
  { id: "bollywood-pictionary", name: "Bollywood Pictionary", destination: "India", blurb: "Draw the movie, shout the title. Host a room, put it on the TV, collect points.", players: "3+ players · Host + TV screen", icon: "charades", href: "/games/bollywood-pictionary" },
  { id: "dumb-charades", name: "Dumb Charades", destination: "India", blurb: "No words allowed. Act it, guess it, laugh about it.", players: "4+ players · Party rooms", icon: "charades" },
];

export const copy = {
  brandTop: "Passport to the",
  brandBottom: "World's Games",
  nav: ["Discover", "Countries", "Games", "My Passport"],
  headline: ["Play the world.", "Collect the journey."],
  subline:
    "Traditional games from Nigeria & Ghana, the Philippines, India and South Korea — played with friends or a bot, and collected as stamps in your passport.",
  playFriend: "Play with a Friend",
  playBot: "Play vs Bot",
  trustLine1: "Private rooms · Bots · Async turns",
  trustLine2: "Rules reviewed by cultural advisors · Child-safe by design.",
};
