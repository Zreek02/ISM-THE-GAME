/* Welt-Test: Tuer-Uebergaenge, Spawns, Entities. Ausfuehren: node tests/world.test.mjs */
import { world, tileAt, DOORS, ENTITIES, findSpawn } from "../static/src/data/maps.mjs";

let failed = 0;
function assert(cond, msg) {
  if (!cond) { console.error("FAIL:", msg); failed++; }
}

/* 1) Alle Tuer-Paare: Ruecktuer existiert, Spawn daneben begehbar & im Bereich */
for (const [fromId, doors] of Object.entries(DOORS)) {
  for (const destId of Object.values(doors)) {
    const dest = world[destId];
    const backChar = Object.entries(DOORS[destId]).find(([, tgt]) => tgt === fromId);
    assert(backChar, `Ruecktuer fehlt: ${fromId} -> ${destId}`);
    if (!backChar) continue;
    let found = null;
    outer:
    for (let y = 0; y < dest.h; y++) {
      for (let x = 0; x < dest.w; x++) {
        if (dest.rows[y][x] === backChar[0]) { found = { x, y }; break outer; }
      }
    }
    assert(found, `Tuer-Zeichen '${backChar[0]}' nicht in Karte ${destId} gefunden`);
    if (!found) continue;
    const spots = [[found.x, found.y - 1], [found.x - 1, found.y], [found.x + 1, found.y], [found.x, found.y + 1]];
    const spot = spots.find(([sx, sy]) => !tileAt(dest, sx, sy).solid);
    assert(spot && spot[0] >= 0 && spot[1] >= 0, `Kein begehbarer Spawn neben Tuer ${backChar[0]} in ${destId}`);
  }
}

/* 2) Jede Karte hat einen Spawn-Marker */
for (const id of Object.keys(world)) {
  const s = findSpawn(id);
  assert(!tileAt(world[id], s.x, s.y).solid, `Spawn in ${id} nicht begehbar`);
}

/* 3) Alle Entities haben gueltige Action-Definitionen (nur bekannte Zeichen) */
for (const id of Object.keys(world)) {
  for (const e of world[id].entities) {
    assert(ENTITIES[e.char] && ENTITIES[e.char].action, `Unbekanntes Entity '${e.char}' in ${id}`);
  }
}

/* 4) Tuer-Zeichen sind von begehbarem Feld aus erreichbar (Feld darueber/darunter pruefen) */
for (const [id, map] of Object.entries(world)) {
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const ch = map.rows[y][x];
      if (DOORS[id] && DOORS[id][ch]) {
        const reachable = [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]]
          .some(([sx, sy]) => !tileAt(map, sx, sy).solid);
        assert(reachable, `Tuer '${ch}' in ${id} bei (${x},${y}) ist unzugänglich`);
      }
    }
  }
}

if (failed) {
  console.error(`${failed} Test(s) fehlgeschlagen`);
  process.exit(1);
}
console.log(`Welttest OK: ${Object.keys(world).length} Karten, ${Object.values(world).reduce((n, m) => n + m.entities.length, 0)} Entities, alle Tueren begehbar`);
