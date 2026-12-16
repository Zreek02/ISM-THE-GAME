/* ISM – THE GAME: Phaser-Welt-Szene (Bewegung, Kollision, Interaktion) */
import { state, save, bus } from "../core/state.mjs";
import { world, tileAt, DOORS, findSpawn, TILE, ENTITIES, TILE_SIZE } from "../data/maps.mjs";
import { toast, openOverlay, closeOverlay, isPaused, currentGameScreen } from "../ui/ui.mjs";

const PLAYER_SIZE = 20;
const SPEED = 150;

export class WorldScene extends Phaser.Scene {
  constructor() {
    super("world");
    this.paused = false;
    bus.on("overlay-open", () => { this.paused = true; });
    bus.on("overlay-close", () => { this.paused = false; });
  }

  init() {
    this.playerEmoji = state.char ? state.char.emoji : "🧑‍💼";
  }

  create() {
    const map = world[state.map];
    this.physics.world.setBounds(0, 0, map.w * TILE_SIZE, map.h * TILE_SIZE);
    this.cameras.main.setBounds(0, 0, map.w * TILE_SIZE, map.h * TILE_SIZE);
    this.buildMap(map);

    this.player = this.add.text(state.px, state.py, this.playerEmoji, { fontSize: "24px" }).setOrigin(0.5);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys("W,A,S,D,E");
    this.keys.E.on("down", () => this.tryInteract());

    this.scaleCanvas();
  }

  scaleCanvas() {
    const map = world[state.map];
    const wrap = document.getElementById("game-wrap");
    const availableW = wrap ? wrap.clientWidth : 900;
    const zoom = Math.max(1, Math.min(2.2, availableW / (map.w * TILE_SIZE)));
    this.cameras.main.setZoom(zoom);
    this.cameras.main.centerOn(state.px, state.py);
  }

  buildMap(map) {
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        const ch = map.rows[y][x];
        const ent = ENTITIES[ch];
        const t = ent ? TILE[ent.bg] : (TILE[ch] || TILE["#"]);
        const rect = this.add.rectangle(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE, TILE_SIZE);
        rect.setFillStyle(Phaser.Display.Color.HexStringToColor(t.color).color);
        if (t.desk) {
          this.add.rectangle(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE - 8, TILE_SIZE - 8)
            .setFillStyle(Phaser.Display.Color.HexStringToColor("#5d452a").color);
        }
        if (t.rack) {
          for (let i = 0; i < 3; i++) {
            this.add.rectangle(x * TILE_SIZE + 7 + i * 9, y * TILE_SIZE + 8, 5, 5).setFillStyle(0x3fb27f);
            this.add.rectangle(x * TILE_SIZE + 7 + i * 9, y * TILE_SIZE + 16, 5, 5).setFillStyle(0xf0c674);
          }
        }
        if (ch === "W") {
          this.add.rectangle(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2 + 2, TILE_SIZE - 8, TILE_SIZE - 22)
            .setFillStyle(Phaser.Display.Color.HexStringToColor("#7fb3d9").color);
        }
        const emoji = t.emoji;
        if (emoji) {
          this.add.text(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, emoji, { fontSize: "26px" }).setOrigin(0.5);
        }
      }
    }
    for (const e of map.entities) {
      this.add.text(e.x * TILE_SIZE + TILE_SIZE / 2, e.y * TILE_SIZE + TILE_SIZE / 2, e.emoji, { fontSize: "26px" }).setOrigin(0.5);
    }
  }

  solidAtPixel(map, px, py) {
    return tileAt(map, Math.floor(px / TILE_SIZE), Math.floor(py / TILE_SIZE)).solid;
  }

  canMove(map, nx, ny) {
    const half = PLAYER_SIZE / 2;
    const corners = [
      [nx - half, ny - half], [nx + half, ny - half],
      [nx - half, ny + half], [nx + half, ny + half],
    ];
    return corners.every(([cx, cy]) => !this.solidAtPixel(map, cx, cy));
  }

  nearestEntity() {
    const map = world[state.map];
    let best = null, bestDist = 48;
    for (const e of map.entities) {
      const ex = e.x * TILE_SIZE + TILE_SIZE / 2;
      const ey = e.y * TILE_SIZE + TILE_SIZE / 2;
      const dist = Math.hypot(ex - state.px, ey - state.py);
      if (dist < bestDist) { best = e; bestDist = dist; }
    }
    return best;
  }

  tryInteract() {
    if (this.paused || isPaused() || currentGameScreen() !== "screen-game") return;
    const e = this.nearestEntity();
    if (e) openOverlay(e);
  }

  update(time, delta) {
    if (this.paused || isPaused() || currentGameScreen() !== "screen-game") return;
    const map = world[state.map];
    let dx = 0, dy = 0;
    if (this.cursors.left.isDown || this.keys.A.isDown) dx -= 1;
    if (this.cursors.right.isDown || this.keys.D.isDown) dx += 1;
    if (this.cursors.up.isDown || this.keys.W.isDown) dy -= 1;
    if (this.cursors.down.isDown || this.keys.S.isDown) dy += 1;
    if (dx && dy) { dx *= 0.707; dy *= 0.707; }

    const dt = delta / 1000;
    const nx = state.px + dx * SPEED * dt;
    const ny = state.py + dy * SPEED * dt;
    if (this.canMove(map, nx, state.py)) state.px = nx;
    if (this.canMove(map, state.px, ny)) state.py = ny;
    this.player.setPosition(state.px, state.py);
    this.cameras.main.centerOn(state.px, state.py);

    /* Tür-Übergänge */
    const ch = map.rows[Math.floor(state.py / TILE_SIZE)][Math.floor(state.px / TILE_SIZE)];
    const doorTarget = DOORS[state.map] && DOORS[state.map][ch];
    if (doorTarget) {
      this.transitionTo(doorTarget);
      return;
    }

    const near = this.nearestEntity();
    const hint = document.getElementById("interact-hint");
    hint.classList.toggle("hidden", !near);
    if (near) hint.textContent = `E – ${near.label}`;
  }

  transitionTo(destMapId) {
    const back = world[destMapId];
    const backChar = Object.entries(DOORS[destMapId]).find(([, tgt]) => tgt === state.map);
    let spot = null;
    if (backChar) {
      outer:
      for (let y = 0; y < back.h; y++) {
        for (let x = 0; x < back.w; x++) {
          if (back.rows[y][x] === backChar[0]) {
            const spots = [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]];
            spot = spots.find(([sx, sy]) => !tileAt(back, sx, sy).solid);
            break outer;
          }
        }
      }
    }
    if (!spot) spot = findSpawn(destMapId);
    state.map = destMapId;
    state.px = spot[0] * TILE_SIZE + TILE_SIZE / 2;
    state.py = spot[1] * TILE_SIZE + TILE_SIZE / 2;
    const hudMap = document.getElementById("hud-map");
    if (hudMap) hudMap.textContent = "📍 " + back.name;
    save();
    this.scene.restart();
  }
}
