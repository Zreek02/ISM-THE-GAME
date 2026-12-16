/* ISM – THE GAME: Weltdaten (Karten, Tiles, NPCs)
   Tile-Legende: '#' Wand, 'W' Fenster, 'G' Gras, 'R' Asphalt, 'T' Baum,
   'F' Zaun, '.' Boden, 'C' Teppich, 'S' Serverrack, 'B' Schreibtisch,
   'P' Pflanze, '@' Spawn, 'd'/'u'/'y' Türen/Treppen (Ziele pro Karte unten)
   NPCs: M Geschäftsführung, H HR, I IT, E Einkauf, K Krisenstab, Q Organigramm,
         V Empfang, X Unbekannte Person, Z Mülltonne, Y Serverraum-Checkpunkt,
         O SoA-Ablage, A Technik-Workshop, N QMB, W Auditor/in, J Bereichs-Ablage */

export const TILE = {
  "#": { solid: true, color: "#4a4f57" },
  W: { solid: true, color: "#2a4d69" },
  G: { solid: false, color: "#1d3f1d" },
  R: { solid: false, color: "#3a3d42" },
  T: { solid: true, color: "#1d3f1d", emoji: "🌳", bg: "#1d3f1d" },
  F: { solid: true, color: "#6b533a" },
  ".": { solid: false, color: "#7d6f57" },
  C: { solid: false, color: "#4c5a75" },
  S: { solid: true, color: "#151a22", rack: true },
  B: { solid: true, color: "#8a6a42", desk: true },
  P: { solid: true, color: "#7d6f57", emoji: "🪴", bg: "#7d6f57" },
  "@": { solid: false, color: "#7d6f57" },
  d: { solid: false, color: "#2f3640", emoji: "🚪" },
  u: { solid: false, color: "#5d6b8a", emoji: "⬆️" },
  y: { solid: false, color: "#5d6b8a", emoji: "⬇️" },
};

export const ENTITIES = {
  M: { emoji: "👔", label: "Geschäftsführung", action: "management", bg: "C" },
  H: { emoji: "🧑‍💼", label: "HR-Leitung", action: "hr", bg: "C" },
  I: { emoji: "🖥️", label: "IT-Leitung", action: "it", bg: "C" },
  E: { emoji: "📦", label: "Einkaufsleitung", action: "suppliers", bg: "C" },
  K: { emoji: "📈", label: "Krisenstab", action: "bia", bg: "C" },
  Q: { emoji: "🧭", label: "Organigramm – Rollen & RACI", action: "orgchart", bg: "C" },
  V: { emoji: "🛎️", label: "Empfang", action: "reception", bg: "." },
  X: { emoji: "🕶️", label: "Unbekannte Person", action: "stranger", bg: "R" },
  Z: { emoji: "🗑️", label: "Mülltonne (Papier)", action: "dumpster", bg: "G" },
  Y: { emoji: "🧯", label: "Serverraum-Checkpunkt", action: "serverroom", bg: "." },
  O: { emoji: "🗂️", label: "ISMS-Ablage – Statement of Applicability", action: "soa", bg: "C" },
  A: { emoji: "🛠️", label: "Technik-Workshop – Action-Items verbauen", action: "workshop", bg: "C" },
  N: { emoji: "📐", label: "QMB – Qualitätsmanagement (ISO 9001)", action: "qmb", bg: "C" },
  W: { emoji: "🎓", label: "Externe(r) Auditor/in", action: "externalaudit", bg: "C" },
  J: { emoji: "🗄️", label: "Bereichs-Ablage – Dokumentenlenkung", action: "storage", bg: "." },
  L: { emoji: "📚", label: "Normen-Bibliothek – Norm-Kataloge", action: "normlibrary", bg: "C" },
};

/* Türkarten: char -> Zielkarte */
export const DOORS = {
  outside: { d: "lobby" },
  lobby: { d: "outside", u: "floor1", y: "serverroom" },
  floor1: { d: "lobby", u: "floor2" },
  floor2: { d: "floor1" },
  serverroom: { d: "lobby" },
};

export const MAPS = {
  outside: {
    name: "Außenbereich – Firmengelände",
    width: 24,
    rows: [
      "FFFFFFFFFFFFFFFFFFFFFFFF",
      "FGGGGGGGGGGGGGGGGGGGGGGF",
      "FGRRXRRRRRRRRRRRRRRRRRRF",
      "FGRTRRRRRRRRRRRRRRRRRRRF",
      "FG@RRRRRRRRRRRRRRRRRRRRF",
      "FGRTRRRRRRRRRRRRRRRRRRRF",
      "FGRRRRRRRRRRRRRRRRRRRRRF",
      "FGGGGGGGGGJGGGGGGGGGGGGF",
      "FGGGGGGGGGGGGGGGGGGGGZGF",
      "F###################d#F",
      "F####################F",
      "########################",
    ],
  },
  lobby: {
    name: "Foyer – Erdgeschoss",
    width: 20,
    rows: [
      "#####d##############",
      "#.....@....#..PP...#",
      "#.V........#.......#",
      "#..B.......#.......#",
      "#..........#.......#",
      "#....CC....#...J...#",
      "#....CC....#.......#",
      "#..........#..PP...#",
      "#...u......#...y...#",
      "#..........#.......#",
      "#..........#.......#",
      "####################",
    ],
  },
  floor1: {
    name: "1. Obergeschoss – Management & HR",
    width: 20,
    rows: [
      "####################",
      "#M.....#....H.....#",
      "#......#....B..N...#",
      "#..B...#..........#",
      "#......#..Q..L....#",
      "#..PP..#..........#",
      "#......#....B.....#",
      "#......#.......J..#",
      "#...................#",
      "#........@.........#",
      "#...d......u.......#",
      "####################",
    ],
  },
  floor2: {
    name: "2. Obergeschoss – IT, Einkauf & Krisenstab",
    width: 20,
    rows: [
      "####################",
      "#I......#....E.....#",
      "#..B....#....B.....#",
      "#.......#.....O....#",
      "#..PP...#....K.....#",
      "#..A....#....B.....#",
      "#.......#..PP...W.J.#",
      "#...................#",
      "#........@.........#",
      "#.........d........#",
      "#...................#",
      "####################",
    ],
  },
  serverroom: {
    name: "Keller – Serverraum",
    width: 16,
    rows: [
      "#####d##########",
      "#..............#",
      "#.SSSS..SSSS..Y#",
      "#.SSSS..SSSS...#",
      "#..............#",
      "#.SSSS..SSSS...#",
      "#.SSSS..SSSS...#",
      "#......J.......#",
      "#......@.......#",
      "################",
    ],
  },
};

/* Karten normalisieren (Breite auffüllen, Entities extrahieren) */
export const world = {};
for (const [id, def] of Object.entries(MAPS)) {
  const rows = def.rows.map((r) => r.padEnd(def.width, "#").slice(0, def.width));
  const entities = [];
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ENTITIES[ch]) entities.push({ x, y, char: ch, ...ENTITIES[ch] });
    }
  }
  world[id] = { id, name: def.name, rows, entities, w: def.width, h: rows.length };
}

export function tileAt(map, x, y) {
  if (x < 0 || y < 0 || y >= map.h || x >= map.w) return TILE["#"];
  const ch = map.rows[y][x];
  return ENTITIES[ch] ? { solid: true } : TILE[ch] || TILE["#"];
}

export function findSpawn(mapId) {
  const map = world[mapId];
  for (let y = 0; y < map.h; y++) {
    const x = map.rows[y].indexOf("@");
    if (x >= 0) return { x, y };
  }
  return { x: 1, y: 1 };
}

export const TILE_SIZE = 32;
