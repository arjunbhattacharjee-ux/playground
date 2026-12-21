// Bollywood Pictionary — movie catalogue and pure game helpers.
// Titles only (facts); no poster art or copyrighted text.

export type Movie = { title: string; year: number; level: "easy" | "medium" | "hard" };

export const MOVIES: Movie[] = [
  // Easy — iconic, drawable titles
  { title: "Sholay", year: 1975, level: "easy" },
  { title: "Dilwale Dulhania Le Jayenge", year: 1995, level: "easy" },
  { title: "Kuch Kuch Hota Hai", year: 1998, level: "easy" },
  { title: "3 Idiots", year: 2009, level: "easy" },
  { title: "Dangal", year: 2016, level: "easy" },
  { title: "Lagaan", year: 2001, level: "easy" },
  { title: "Taare Zameen Par", year: 2007, level: "easy" },
  { title: "Chak De India", year: 2007, level: "easy" },
  { title: "Munna Bhai M.B.B.S.", year: 2003, level: "easy" },
  { title: "Hera Pheri", year: 2000, level: "easy" },
  { title: "Andaz Apna Apna", year: 1994, level: "easy" },
  { title: "Zindagi Na Milegi Dobara", year: 2011, level: "easy" },
  { title: "Yeh Jawaani Hai Deewani", year: 2013, level: "easy" },
  { title: "Queen", year: 2014, level: "easy" },
  { title: "PK", year: 2014, level: "easy" },
  { title: "Bajrangi Bhaijaan", year: 2015, level: "easy" },
  { title: "Sultan", year: 2016, level: "easy" },
  { title: "Padmaavat", year: 2018, level: "easy" },
  { title: "Uri", year: 2019, level: "easy" },
  { title: "Gully Boy", year: 2019, level: "easy" },
  { title: "Pathaan", year: 2023, level: "easy" },
  { title: "Jawan", year: 2023, level: "easy" },
  { title: "Animal", year: 2023, level: "easy" },
  { title: "Stree", year: 2018, level: "easy" },
  { title: "Don", year: 1978, level: "easy" },
  { title: "Deewaar", year: 1975, level: "easy" },
  { title: "Amar Akbar Anthony", year: 1977, level: "easy" },
  { title: "Mr. India", year: 1987, level: "easy" },
  { title: "Qayamat Se Qayamat Tak", year: 1988, level: "easy" },
  { title: "Maine Pyar Kiya", year: 1989, level: "easy" },
  { title: "Hum Aapke Hain Koun", year: 1994, level: "easy" },
  { title: "Karan Arjun", year: 1995, level: "easy" },
  { title: "Border", year: 1997, level: "easy" },
  { title: "Dil To Pagal Hai", year: 1997, level: "easy" },
  { title: "Kaho Naa Pyaar Hai", year: 2000, level: "easy" },
  { title: "Kabhi Khushi Kabhie Gham", year: 2001, level: "easy" },
  { title: "Devdas", year: 2002, level: "easy" },
  { title: "Kal Ho Naa Ho", year: 2003, level: "easy" },
  { title: "Veer-Zaara", year: 2004, level: "easy" },
  { title: "Dhoom", year: 2004, level: "easy" },
  { title: "Rang De Basanti", year: 2006, level: "easy" },
  { title: "Om Shanti Om", year: 2007, level: "easy" },
  { title: "Jab We Met", year: 2007, level: "easy" },
  { title: "Ghajini", year: 2008, level: "easy" },
  { title: "My Name Is Khan", year: 2010, level: "easy" },
  { title: "Barfi", year: 2012, level: "easy" },
  { title: "Chennai Express", year: 2013, level: "easy" },
  { title: "Haider", year: 2014, level: "easy" },
  { title: "Piku", year: 2015, level: "easy" },
  { title: "Pink", year: 2016, level: "easy" },
  { title: "Raees", year: 2017, level: "easy" },
  { title: "Sanju", year: 2018, level: "easy" },
  { title: "War", year: 2019, level: "easy" },
  { title: "Brahmastra", year: 2022, level: "easy" },
  { title: "Rocky Aur Rani Kii Prem Kahaani", year: 2023, level: "easy" },
  // Medium
  { title: "Guide", year: 1965, level: "medium" },
  { title: "Mughal-e-Azam", year: 1960, level: "medium" },
  { title: "Mother India", year: 1957, level: "medium" },
  { title: "Pyaasa", year: 1957, level: "medium" },
  { title: "Anand", year: 1971, level: "medium" },
  { title: "Gol Maal", year: 1979, level: "medium" },
  { title: "Jaane Bhi Do Yaaro", year: 1983, level: "medium" },
  { title: "Masoom", year: 1983, level: "medium" },
  { title: "Tezaab", year: 1988, level: "medium" },
  { title: "Agneepath", year: 1990, level: "medium" },
  { title: "Jo Jeeta Wohi Sikandar", year: 1992, level: "medium" },
  { title: "Darr", year: 1993, level: "medium" },
  { title: "Baazigar", year: 1993, level: "medium" },
  { title: "Rangeela", year: 1995, level: "medium" },
  { title: "Satya", year: 1998, level: "medium" },
  { title: "Sarfarosh", year: 1999, level: "medium" },
  { title: "Dil Chahta Hai", year: 2001, level: "medium" },
  { title: "Company", year: 2002, level: "medium" },
  { title: "Black", year: 2005, level: "medium" },
  { title: "Iqbal", year: 2005, level: "medium" },
  { title: "Khosla Ka Ghosla", year: 2006, level: "medium" },
  { title: "A Wednesday", year: 2008, level: "medium" },
  { title: "Rock On", year: 2008, level: "medium" },
  { title: "Udaan", year: 2010, level: "medium" },
  { title: "Kahaani", year: 2012, level: "medium" },
  { title: "Gangs of Wasseypur", year: 2012, level: "medium" },
  { title: "English Vinglish", year: 2012, level: "medium" },
  { title: "The Lunchbox", year: 2013, level: "medium" },
  { title: "Highway", year: 2014, level: "medium" },
  { title: "Masaan", year: 2015, level: "medium" },
  { title: "Kapoor and Sons", year: 2016, level: "medium" },
  { title: "Neerja", year: 2016, level: "medium" },
  { title: "Newton", year: 2017, level: "medium" },
  { title: "Secret Superstar", year: 2017, level: "medium" },
  { title: "Andhadhun", year: 2018, level: "medium" },
  { title: "Tumbbad", year: 2018, level: "medium" },
  { title: "Article 15", year: 2019, level: "medium" },
  { title: "Chhichhore", year: 2019, level: "medium" },
  { title: "Thappad", year: 2020, level: "medium" },
  { title: "Sardar Udham", year: 2021, level: "medium" },
  { title: "Gangubai Kathiawadi", year: 2022, level: "medium" },
  { title: "12th Fail", year: 2023, level: "medium" },
  // Hard
  { title: "Awaara", year: 1951, level: "hard" },
  { title: "Do Bigha Zamin", year: 1953, level: "hard" },
  { title: "Kaagaz Ke Phool", year: 1959, level: "hard" },
  { title: "Sahib Bibi Aur Ghulam", year: 1962, level: "hard" },
  { title: "Bandini", year: 1963, level: "hard" },
  { title: "Teesri Kasam", year: 1966, level: "hard" },
  { title: "Ankur", year: 1974, level: "hard" },
  { title: "Nishant", year: 1975, level: "hard" },
  { title: "Manthan", year: 1976, level: "hard" },
  { title: "Shatranj Ke Khilari", year: 1977, level: "hard" },
  { title: "Junoon", year: 1978, level: "hard" },
  { title: "Aakrosh", year: 1980, level: "hard" },
  { title: "Ardh Satya", year: 1983, level: "hard" },
  { title: "Mohan Joshi Hazir Ho", year: 1984, level: "hard" },
  { title: "Mirch Masala", year: 1987, level: "hard" },
  { title: "Salaam Bombay", year: 1988, level: "hard" },
  { title: "Parinda", year: 1989, level: "hard" },
  { title: "Lekin", year: 1991, level: "hard" },
  { title: "Rudaali", year: 1993, level: "hard" },
  { title: "Bandit Queen", year: 1994, level: "hard" },
  { title: "Mammo", year: 1994, level: "hard" },
  { title: "Maachis", year: 1996, level: "hard" },
  { title: "1947 Earth", year: 1998, level: "hard" },
  { title: "Hey Ram", year: 2000, level: "hard" },
  { title: "Zubeidaa", year: 2001, level: "hard" },
  { title: "Maqbool", year: 2003, level: "hard" },
  { title: "Hazaron Khwaishein Aisi", year: 2005, level: "hard" },
  { title: "Omkara", year: 2006, level: "hard" },
  { title: "Manorama Six Feet Under", year: 2007, level: "hard" },
  { title: "Dev D", year: 2009, level: "hard" },
  { title: "Paan Singh Tomar", year: 2012, level: "hard" },
  { title: "Ship of Theseus", year: 2012, level: "hard" },
  { title: "Court", year: 2014, level: "hard" },
  { title: "Aligarh", year: 2015, level: "hard" },
  { title: "Mukti Bhawan", year: 2016, level: "hard" },
  { title: "Village Rockstars", year: 2017, level: "hard" },
  { title: "Eeb Allay Ooo", year: 2019, level: "hard" },
];

export type Difficulty = "all" | Movie["level"];

export function pickMovie(difficulty: Difficulty, usedTitles: string[]): Movie {
  const pool = MOVIES.filter((m) => difficulty === "all" || m.level === difficulty);
  const fresh = pool.filter((m) => !usedTitles.includes(m.title));
  const choices = fresh.length ? fresh : pool;
  return choices[Math.floor(Math.random() * choices.length)];
}

export function movieHint(movie: Movie): string {
  const decade = `${Math.floor(movie.year / 10) * 10}s`;
  const words = movie.title.replace(/[^A-Za-z0-9 ]/g, "").trim().split(/\s+/).length;
  return `${decade} · ${words} word${words === 1 ? "" : "s"} · ${movie.level}`;
}

export function normalizeGuess(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isCorrectGuess(guess: string, title: string): boolean {
  const g = normalizeGuess(guess);
  const t = normalizeGuess(title);
  return g.length > 1 && (g === t || t.startsWith(g + " ") || g.startsWith(t + " "));
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeRoomCode(length = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return code;
}

export function peerIdForRoom(code: string): string {
  return `pwg-bollywood-${code.toLowerCase()}`;
}
