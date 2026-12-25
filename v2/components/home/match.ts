/**
 * A live football match for the campus drawing: two student teams, a ball and a crowd.
 * Positions are in metres: x runs across the pitch (0-68), z away from the far goal line (0-100).
 * Orange attacks the far goal. White attacks the near goal, which is below the edge of the picture.
 *
 * With the ball a player dribbles, looks for the best free teammate, or shoots. Teammates offer
 * short passes, spread out and make runs. The other team sends one player to press and one to
 * cover, while the rest mark. There is no script, so every match is different.
 */

type Team = 0 | 1; // 0 is orange, 1 is white.
interface Spot { x: number; z: number }
interface Player extends Spot {
  team: Team; keeper: boolean; home: Spot; vx: number; vz: number; stride: number;
  /** Seconds before this player may win the ball again, of a kick being drawn, of a forward run, and since the last touch. */
  rest: number; kick: number; run: number; lastTouch: number;
  skin: string; hair: string; longHair: boolean; speed: number;
}
interface Flight { from: Spot; to: Spot; time: number; length: number; lift: number; receiver: Player | null; shot?: "goal" | "saved" | "wide"; leaves?: boolean }
interface Fan { x: number; size: number; color: string; phase: number; skin: string }

const SHIRTS = ["#f97316", "#f1f5f9"];
const SHORTS = ["#1e293b", "#1d4ed8"];
const SKINS = ["#8a5a3c", "#9a6846", "#a87450", "#7a4e34"];
const FAN_COLORS = ["#f97316", "#e2e8f0", "#dc2626", "#facc15", "#60a5fa", "#1e3a8a", "#34d399"];
const FLAGS = [250, 520, 900, 1150];
const CENTRE: Spot = { x: 34, z: 50 };
/** Seconds from the end of a celebration to the kick-off. */
const RESTART = 6.5;
/** Where players stand when the ball is in the middle. The first is the white goalkeeper; orange's is out of the picture. */
const LINE_UP: [Team, x: number, z: number][] = [
  [1, 34, 1.4], [1, 14, 20], [1, 34, 16], [1, 54, 20], [1, 22, 34], [1, 46, 34], [1, 34, 46],
  [0, 20, 60], [0, 48, 60], [0, 10, 45], [0, 34, 47], [0, 58, 45], [0, 24, 30], [0, 44, 29],
];

const between = (low: number, high: number) => low + Math.random() * (high - low);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = <T extends Spot>(list: T[], to: Spot) => list.reduce((a, b) => (distance(a, to) <= distance(b, to) ? a : b));
/** How far a spot is from the straight line between two others. */
function fromLine(p: Spot, a: Spot, b: Spot) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}

/** Metres on the pitch to a point in the drawing. Matches the lines drawn by draw-campus.py. */
function project(x: number, z: number) {
  const v = z / 100;
  const depth = v / (v + 1.903 * (1 - v));
  const left = 96 - 286 * depth;
  return { px: left + (x / 68) * (1180 + 570 * depth), py: 832 + 328 * depth, scale: 0.6 + depth * 1.15 };
}

export class Match {
  private players: Player[] = LINE_UP.map(([team, x, z], i) => ({
    team, keeper: i === 0, home: { x, z }, x, z, vx: 0, vz: 0, stride: i, rest: 0, kick: 0, run: 0, lastTouch: -20,
    skin: pick(SKINS), hair: pick(["#111", "#1c1410"]), longHair: i % 5 === 2, speed: between(0.93, 1.07),
  }));
  private fans: Fan[] = Array.from({ length: 64 }, () => ({ x: between(230, 1140), size: between(0.55, 0.68), color: pick(FAN_COLORS), phase: between(0, 6.3), skin: pick(SKINS) }))
    .filter((f) => f.x < 625 || f.x > 748);
  private ball = { ...CENTRE, height: 0, vx: 0, vz: 0 };
  private owner: Player | null = null;
  private lastPasser: Player | null = null;
  private flight: Flight | null = null;
  private presser: Player | null = null;
  private scorer: Player | null = null;
  private think = 0;
  /** Seconds the same player has had the ball. */
  private held = 0;
  private cheer = 0;
  /** Seconds until the kick-off that follows a goal. */
  private restart = 0;
  private kicksOff: Team = 0;
  private time = 0;

  constructor() {
    this.take(this.players[10]);
  }

  /** Move everything on by a number of seconds. */
  step(seconds: number) {
    const dt = Math.min(seconds, 0.05);
    this.time += dt;
    this.cheer = Math.max(0, this.cheer - dt);
    for (const p of this.players) { p.rest = Math.max(0, p.rest - dt); p.kick = Math.max(0, p.kick - dt); p.run = Math.max(0, p.run - dt); }
    if (this.restart > 0) this.waitForKickOff(dt);
    else if (this.flight) this.fly(this.flight, dt);
    else if (this.owner) this.decide(this.owner, dt);
    else this.roll(dt);
    this.players.forEach((p) => this.move(p, this.aim(p), dt));
  }

  private side(team: Team) { return this.players.filter((p) => p.team === team); }
  private rivals(team: Team) { return this.players.filter((p) => p.team !== team && !p.keeper); }

  private take(p: Player) {
    if (this.owner !== p && this.lastPasser?.team !== p.team) this.lastPasser = null;
    this.owner = p;
    this.flight = null;
    this.ball.height = 0;
    this.held = 0;
    p.lastTouch = this.time;
    // Under pressure the ball moves on quickly; with room there is time to look up and run with it.
    const room = distance(nearest(this.rivals(p.team), p), p);
    this.think = p.keeper ? between(1.4, 2.2) : room < 3.5 ? between(0.35, 0.8) : between(0.9, 2.4);
  }

  private kickBall(p: Player, to: Spot, speed: number, lift: number, extra: Partial<Flight> = {}) {
    const from = { x: this.ball.x, z: this.ball.z };
    this.flight = { from, to, time: 0, length: Math.max(0.3, distance(from, to) / speed), lift, receiver: null, ...extra };
    this.lastPasser = p;
    this.owner = null;
    p.kick = 0.35;
    p.rest = 0.6;
    p.lastTouch = this.time;
  }

  /** What the player with the ball does. */
  private decide(p: Player, dt: number) {
    const ahead = p.team === 0 ? -1 : 1;
    const speed = Math.hypot(p.vx, p.vz);
    const heading = speed > 0.6 ? { x: p.vx / speed, z: p.vz / speed } : { x: 0, z: ahead };
    // The ball is pushed a little ahead and caught up with, step by step.
    const touch = 0.55 + 0.6 * Math.abs(Math.sin(p.stride * 0.5)) * Math.min(1, speed / 4);
    this.ball.x += (p.x + heading.x * touch - this.ball.x) * Math.min(1, dt * 11);
    this.ball.z += (p.z + heading.z * touch - this.ball.z) * Math.min(1, dt * 11);

    if (!p.keeper) {
      for (const rival of this.rivals(p.team)) {
        if (rival.rest > 0 || distance(rival, this.ball) > 1.5 || Math.random() > dt * (rival.team === 0 ? 2.6 : 1.7)) continue;
        rival.kick = 0.25;
        if (Math.random() < 0.55) { p.rest = 1; this.take(rival); return; }
        if (Math.random() < 0.6) { // The tackle knocks the ball free.
          p.rest = 0.5; rival.rest = 0.4; this.owner = null;
          const angle = between(0, 6.28), force = between(4, 7.5);
          this.ball.vx = Math.cos(angle) * force; this.ball.vz = Math.sin(angle) * force;
          return;
        }
        rival.rest = 1.1; // Beaten by the dribble.
      }
    }

    this.think -= dt;
    this.held += dt;
    const room = distance(nearest(this.rivals(p.team), p), p);
    if (this.think > 0 && !(room < 1.8 && Math.random() < dt * 3)) return;
    if (p.team === 0 && this.shoot(p, room)) return;
    if (p.team === 1 && p.z > 52 && Math.random() < 0.55) { // A long shot at the near goal, out of the picture.
      this.kickBall(p, { x: between(28, 40), z: 108 }, 25, 1.6, { leaves: true });
      return;
    }
    const pass = this.findPass(p);
    if (!pass) { this.think = between(0.3, 0.6); return; }
    const { mate, blocked } = pass;
    const far = distance(p, mate);
    const chip = blocked || far > 25;
    const speedOfPass = chip ? 15 : 11 + far * 0.3;
    const lead = (far / speedOfPass) * 0.8;
    // Passes are rarely perfect, and long ones less so.
    const miss = far * 0.045;
    this.kickBall(p, { x: clamp(mate.x + mate.vx * lead + between(-miss, miss), 2, 66), z: clamp(mate.z + mate.vz * lead + between(-miss, miss), 3, 67) }, speedOfPass, chip ? between(2, 3.4) : 0.05, { receiver: mate });
    if (!p.keeper && Math.random() < 0.45) p.run = between(1.2, 2.2); // Pass and move.
  }

  private shoot(p: Player, room: number) {
    const range = Math.hypot(p.x - 34, p.z);
    if (range > 27 || Math.random() > (range < 17 ? 0.9 : 0.45) * (room < 1.5 ? 0.6 : 1)) return false;
    const luck = Math.random(), goal = range < 13 ? 0.45 : range < 20 ? 0.3 : 0.15;
    const shot = luck < goal ? "goal" : luck < goal + 0.36 ? "saved" : "wide";
    const x = shot === "wide" ? 34 + pick([-1, 1]) * between(3.6, 7) : 34 + (shot === "goal" ? pick([-1, 1]) * between(1.2, 2.3) : between(-2.3, 2.3));
    this.kickBall(p, { x, z: shot === "saved" ? 1.6 : shot === "wide" ? -2.5 : -0.8 }, 23, between(0.4, shot === "wide" ? 3 : 1.5), { shot });
    return true;
  }

  /** Every teammate gets marks for room, a clear path and progress, and loses some for having just had the ball. */
  private findPass(p: Player) {
    const ahead = p.team === 0 ? -1 : 1, rivals = this.rivals(p.team);
    let best: { mate: Player; blocked: boolean } | null = null, top = p.keeper || this.held > 3 ? -99 : 3;
    for (const mate of this.side(p.team)) {
      const far = distance(p, mate);
      if (mate === p || mate.keeper || far < 6 || far > (p.keeper ? 48 : 36)) continue;
      const room = Math.min(9, distance(nearest(rivals, mate), mate));
      const path = Math.min(4, ...rivals.map((r) => (distance(r, p) < 1.6 ? 4 : fromLine(r, p, mate))));
      const blocked = path < 1.5;
      if (blocked && far < 16 && this.held < 4) continue;
      const waited = this.time - mate.lastTouch;
      const marks = room * 0.9 + path * 1.3 + clamp(ahead * (mate.z - p.z), -12, 18) * 0.2 + (mate.run > 0 ? 2 : 0)
        + Math.min(6, waited * 0.35) - Math.abs(far - 14) * 0.12 - (mate === this.lastPasser ? 7 : 0) - (blocked ? 3 : 0) + between(0, 4);
      if (marks > top) { top = marks; best = { mate, blocked }; }
    }
    return best;
  }

  private fly(f: Flight, dt: number) {
    f.time += dt;
    const t = Math.min(1, f.time / f.length);
    const along = f.lift < 0.3 ? 1 - (1 - t) ** 1.35 : t; // A ball on the grass slows down.
    this.ball.x = f.from.x + (f.to.x - f.from.x) * along;
    this.ball.z = f.from.z + (f.to.z - f.from.z) * along;
    this.ball.height = f.lift * 4 * t * (1 - t);
    if (this.scorer) { if (this.cheer <= 0) this.restart = RESTART; return; }

    if (!f.shot && !f.leaves && this.ball.height < 0.9 && f.time > 0.12) {
      const team = this.lastPasser!.team;
      for (const p of this.players) {
        if (p.rest > 0 || p.keeper) continue;
        const reach = distance(p, this.ball);
        if (p.team !== team ? reach < 1.3 && Math.random() < dt * 11 : reach < 0.9 && (p === f.receiver || t > 0.5)) { this.take(p); return; }
      }
    }
    if (t < 1) return;
    this.ball.height = 0;
    const keeper = this.players[0];
    if (f.shot === "goal") { this.scorer = this.lastPasser; this.cheer = 3.4; this.kicksOff = 1; return; }
    if (f.shot === "saved") {
      if (Math.random() < 0.65) return this.take(keeper);
      this.flight = null; // Pushed away, back into play.
      this.ball.vx = between(-9, 9); this.ball.vz = between(5, 10); keeper.rest = 1.2;
      return;
    }
    if (f.shot === "wide") { if (f.time > f.length + 0.7) { this.ball.x = clamp(f.to.x, 29, 39); this.ball.z = 4; this.take(keeper); } return; }
    if (f.leaves) { // Orange's goalkeeper, who is out of the picture, kicks it back.
      if (f.time < f.length + 0.9) return;
      const mate = pick(this.side(0).filter((p) => p.z > 25));
      this.flight = { from: { x: 34, z: 98 }, to: { x: clamp(mate.x, 5, 63), z: clamp(mate.z, 20, 60) }, time: 0, length: 1.9, lift: 5, receiver: mate };
      this.lastPasser = mate;
      return;
    }
    const speed = f.lift < 0.3 ? 3.5 : 5, far = distance(f.from, f.to) || 1;
    this.flight = null;
    this.ball.vx = ((f.to.x - f.from.x) / far) * speed; this.ball.vz = ((f.to.z - f.from.z) / far) * speed;
  }

  /** Nobody has the ball: it rolls until someone reaches it. */
  private roll(dt: number) {
    const b = this.ball, slow = Math.exp(-dt * 1.1);
    b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= slow; b.vz *= slow;
    if (b.x < 1 || b.x > 67) { b.vx *= -0.3; b.x = clamp(b.x, 1, 67); }
    if (b.z < 2 || b.z > 68) { b.vz *= -0.3; b.z = clamp(b.z, 2, 68); }
    const ready = this.players.filter((p) => p.rest <= 0 && distance(p, b) < 1.1);
    if (ready.length) this.take(nearest(ready, b));
  }

  private waitForKickOff(dt: number) {
    this.restart -= dt;
    this.flight = null; this.owner = null; this.scorer = null;
    // The goalkeeper picks the ball out of the net and throws it to the centre while everyone jogs back.
    const keeper = this.players[0], t = clamp((RESTART - 1 - this.restart) / 2.2, 0, 1);
    this.ball.x = keeper.x + (CENTRE.x - keeper.x) * t;
    this.ball.z = 1 + (CENTRE.z - 1) * t;
    this.ball.height = 4 * t * (1 - t) * 4;
    this.ball.vx = 0; this.ball.vz = 0;
    if (this.restart <= 0) this.take(nearest(this.side(this.kicksOff).filter((p) => !p.keeper), CENTRE));
  }

  /** Where a player wants to be, and how fast they try to get there. */
  private aim(p: Player): Spot & { pace: number } {
    const b = this.ball, f = this.flight, ahead = p.team === 0 ? -1 : 1;
    if (p.keeper) {
      if (f?.shot && !this.scorer) return { x: f.shot === "saved" ? f.to.x : 34 + Math.sign(34 - f.to.x) * 0.8, z: 1.4, pace: 5 };
      if (this.owner === p) return { x: 34, z: 5, pace: 2 };
      return { x: 34 + clamp((b.x - 34) * 0.13, -2.2, 2.2), z: 1.4 + clamp((40 - b.z) * 0.03, 0, 1), pace: 2.5 };
    }
    if (this.scorer) { // The team runs to the scorer; the others walk back.
      if (p.team !== this.scorer.team) return { x: p.home.x, z: p.home.z, pace: 1.6 };
      const corner = { x: this.scorer.x < 34 ? 14 : 54, z: 9 }, i = this.players.indexOf(p);
      return p === this.scorer ? { ...corner, pace: 6 } : { x: this.scorer.x + Math.cos(i * 1.1) * 2.6, z: this.scorer.z + Math.sin(i * 1.1) * 2.6, pace: 6 };
    }
    if (this.restart > 0) {
      const own = p.team === 0 ? Math.max(53, p.home.z + 14) : Math.min(47, p.home.z);
      const first = p === nearest(this.side(this.kicksOff).filter((q) => !q.keeper), CENTRE);
      return first ? { x: 34, z: 50 - ahead * 0.8, pace: 5 } : { x: p.home.x, z: Math.min(own, 68), pace: 6 };
    }
    if (this.owner === p) return this.dribble(p, ahead);
    if (f?.receiver === p) return { ...f.to, pace: 6.6 };

    const attack = (this.owner ?? f?.receiver ?? this.lastPasser)?.team === p.team;
    const loose = !this.owner && !f;
    const mates = this.side(p.team).filter((q) => !q.keeper);
    // The whole team moves with the ball, up when attacking and back when defending.
    const shape = {
      x: p.home.x + (b.x - 34) * (attack ? 0.2 : 0.42) + Math.sin(this.time * 0.35 + p.home.z) * 2.5,
      z: p.home.z + (clamp(b.z, 0, 70) - 42) * 0.55 + ahead * (attack ? 5 : -4) + Math.cos(this.time * 0.3 + p.home.x) * 2.5,
    };
    if (loose && p === nearest(mates, b)) return { x: b.x + b.vx * 0.3, z: b.z + b.vz * 0.3, pace: 6.6 };
    let goal: Spot = shape, pace = 3.6;
    if (attack) {
      const holder: Spot = this.owner ?? f?.to ?? b;
      const helpers = mates.filter((q) => q !== this.owner && q !== f?.receiver).sort((a, c) => distance(a, holder) - distance(c, holder));
      const place = helpers.indexOf(p);
      if (p.run <= 0 && Math.random() < 0.0016) p.run = between(1.4, 2.6);
      if (p.run > 0) { goal = { x: p.x + (p.x < 34 ? 2 : -2), z: p.z + ahead * 9 }; pace = 6.2; }
      else if (place === 0 || place === 1) { // The two nearest offer a short pass, one on each side.
        const wing = place === 0 ? Math.sign(p.x - holder.x || 1) : -Math.sign(helpers[0].x - holder.x || 1);
        goal = { x: holder.x + wing * 11, z: holder.z + ahead * (place === 0 ? 5 : -4) };
        goal = { x: goal.x * 0.6 + shape.x * 0.4, z: goal.z * 0.6 + shape.z * 0.4 };
        pace = 4.8;
      }
      for (const q of mates) { // Keep apart, so there is always someone free.
        const gap = distance(p, q);
        if (q !== p && gap > 0.01 && gap < 9) { goal.x += ((p.x - q.x) / gap) * (9 - gap) * 0.7; goal.z += ((p.z - q.z) / gap) * (9 - gap) * 0.7; }
      }
      const marker = nearest(this.rivals(p.team), p), close = distance(marker, p);
      if (close > 0.01 && close < 4) { goal.x += ((p.x - marker.x) / close) * 3; goal.z += ((p.z - marker.z) / close) * 1.5; }
    } else {
      const target: Spot = f && !f.shot ? f.to : b, held = this.owner?.keeper;
      const able = mates.filter((q) => q.rest < 0.3);
      const closest = able.length ? nearest(able, target) : null;
      if (closest && (!this.presser || this.presser.team !== p.team || this.presser.rest > 0.3 || distance(this.presser, target) > distance(closest, target) + 2)) this.presser = closest;
      const cover = nearest(mates.filter((q) => q !== this.presser), target);
      if (p === this.presser && !held && !f?.leaves) { goal = { x: target.x, z: target.z }; pace = distance(p, target) > 7 ? 6 : 5; }
      else if (p === cover && !held) { goal = { x: target.x + (34 - target.x) * 0.15, z: target.z - ahead * 6 }; pace = 4.8; }
      else { // Mark the nearest free rival from the goal side, without leaving the shape.
        const foe = nearest(this.rivals(p.team).filter((r) => r !== this.owner), shape);
        if (distance(foe, shape) < 13) { goal = { x: shape.x * 0.45 + foe.x * 0.55, z: shape.z * 0.45 + (foe.z - ahead * 2) * 0.55 }; pace = 4.4; }
      }
    }
    return { x: clamp(goal.x, 3, 65), z: clamp(goal.z, 4, 67), pace };
  }

  /** Run with the ball towards goal, but around whoever is in the way. */
  private dribble(p: Player, ahead: number) {
    let x = p.team === 0 ? (34 - p.x) * 0.012 * Math.max(0, 45 - p.z) * 0.12 : 0, z: number = ahead;
    for (const rival of this.rivals(p.team)) {
      const gap = distance(rival, p);
      if (gap > 7 || gap < 0.01) continue;
      const push = ((7 - gap) / 7) * 1.7;
      x += ((p.x - rival.x) / gap) * push || (p.x < 34 ? push : -push);
      z += ((p.z - rival.z) / gap) * push * 0.6;
    }
    if (p.x < 6) x += 0.8;
    if (p.x > 62) x -= 0.8;
    if (p.z > 60 && p.team === 1) z -= 1.2;
    const length = Math.hypot(x, z) || 1;
    const room = distance(nearest(this.rivals(p.team), p), p);
    return { x: clamp(p.x + (x / length) * 6, 2, 66), z: clamp(p.z + (z / length) * 6, 4, 66), pace: room > 6 ? 5.4 : 4.4 };
  }

  private move(p: Player, to: Spot & { pace: number }, dt: number) {
    let dx = to.x - p.x, dz = to.z - p.z;
    const far = Math.hypot(dx, dz) || 1;
    const speed = Math.min(to.pace * p.speed * (p.rest > 0.5 ? 0.55 : 1), far * 1.4); // Slows down on arrival, stumbles after losing the ball.
    dx = (dx / far) * speed; dz = (dz / far) * speed;
    for (const q of this.players) { // Bodies do not overlap.
      const gap = distance(p, q);
      if (q !== p && gap > 0.01 && gap < 1.1) { dx += ((p.x - q.x) / gap) * 2.5; dz += ((p.z - q.z) / gap) * 2.5; }
    }
    const change = Math.hypot(dx - p.vx, dz - p.vz), most = 11 * dt; // Nobody turns or stops at once.
    const share = change > most ? most / change : 1;
    p.vx += (dx - p.vx) * share; p.vz += (dz - p.vz) * share;
    const fast = Math.max(1, Math.hypot(p.vx, p.vz) / 7.2);
    p.vx /= fast; p.vz /= fast;
    p.x += p.vx * dt; p.z += p.vz * dt;
    p.stride += Math.hypot(p.vx, p.vz) * dt * 2.3;
  }

  draw(c: CanvasRenderingContext2D) {
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const x of FLAGS) this.drawFlag(c, x);
    for (const fan of this.fans) this.drawFan(c, fan);
    const ball = { z: this.ball.z, draw: () => this.drawBall(c) };
    [...this.players.map((p) => ({ z: p.z, draw: () => this.drawPlayer(c, p) })), ball].sort((a, b) => a.z - b.z).forEach((item) => item.draw());
  }

  private drawFlag(c: CanvasRenderingContext2D, x: number) {
    const wave = Math.sin(this.time * 3 + x) * 2.5;
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x, 826); c.lineTo(x, 790); c.stroke();
    c.fillStyle = "#f97316";
    c.beginPath(); c.moveTo(x, 790); c.quadraticCurveTo(x + 10, 790 + wave, x + 21, 796 - wave * 0.6); c.quadraticCurveTo(x + 10, 801 + wave, x, 804); c.fill();
  }

  private drawFan(c: CanvasRenderingContext2D, { x, size: s, color, phase, skin }: Fan) {
    const joy = this.cheer > 0;
    const y = 824 - (joy ? Math.abs(Math.sin(this.time * 7 + phase)) * 8 : Math.max(0, Math.sin(this.time * 1.6 + phase)) * 1.2);
    c.strokeStyle = "#141c2e"; c.lineWidth = 4 * s;
    c.beginPath(); c.moveTo(x - 2 * s, y - 14 * s); c.lineTo(x - 2 * s, y); c.moveTo(x + 3 * s, y - 14 * s); c.lineTo(x + 3 * s, y); c.stroke();
    if (joy) {
      c.strokeStyle = skin; c.lineWidth = 3 * s;
      c.beginPath(); c.moveTo(x - 5 * s, y - 28 * s); c.lineTo(x - 9 * s, y - 43 * s); c.moveTo(x + 6 * s, y - 28 * s); c.lineTo(x + 10 * s, y - 43 * s); c.stroke();
    }
    c.fillStyle = color;
    c.beginPath(); c.roundRect(x - 5 * s, y - 31 * s, 11 * s, 18 * s, 4 * s); c.fill();
    this.drawHead(c, x + 0.5 * s, y - 36 * s, s, skin, "#111", false, 0);
  }

  private drawHead(c: CanvasRenderingContext2D, x: number, y: number, s: number, skin: string, hair: string, long: boolean, lean: number) {
    if (long) { c.strokeStyle = hair; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x - lean * 3 * s, y - s); c.lineTo(x - (lean * 7 + 1) * s, y + 7 * s); c.stroke(); }
    c.fillStyle = skin; c.beginPath(); c.arc(x, y, 5 * s, 0, 7); c.fill();
    c.fillStyle = hair; c.beginPath(); c.arc(x, y - 0.8 * s, 5.4 * s, Math.PI, 0); c.fill();
  }

  private drawPlayer(c: CanvasRenderingContext2D, p: Player) {
    const { px, py, scale: s } = project(p.x, p.z);
    const speed = Math.hypot(p.vx, p.vz);
    const pace = Math.min(1, speed / 3.5);
    const side = clamp(p.vx / 2.5, -1, 1);
    const joy = this.cheer > 0 && p.team === this.scorer?.team;
    const jump = joy ? Math.abs(Math.sin(this.time * 6 + p.home.x)) * 6 * s : Math.abs(Math.sin(p.stride)) * 1.6 * pace * s;
    c.fillStyle = "rgba(8,20,12,.28)";
    c.beginPath(); c.ellipse(px, py, 9 * s, 3 * s, 0, 0, 7); c.fill();
    const shot = this.flight?.shot === "saved" && p.keeper ? this.flight : null;
    const dive = shot ? clamp((shot.time / shot.length - 0.45) * 2.2, 0, 1) * clamp((shot.to.x - 34) / 1.2, -1, 1) : 0;
    c.save();
    if (dive) { c.translate(px, py); c.rotate(dive * 1.15); c.translate(-px, -py); }

    const y = py - jump, hip = y - 15 * s, neck = y - 30 * s, lean = side * 2.5 * pace * s;
    // Legs swing along the run: sideways when running across, up and down when running away or closer.
    const reach = 1.5 + 5.5 * Math.abs(side);
    for (const leg of [0, Math.PI]) {
      const strike = leg && p.kick > 0 ? Math.sin((p.kick / 0.35) * Math.PI) : 0; // The kicking leg.
      const swing = Math.sin(p.stride + leg) * pace * (1 - strike) + strike * 1.5, bend = Math.max(0, Math.cos(p.stride + leg)) * pace * (1 - strike) + strike * 0.7;
      const at = px + (leg ? 2.2 : -2.2) * s * (1 - Math.abs(side) * 0.6);
      const kneeX = at + swing * reach * 0.7 * s * Math.sign(side || 1), footX = at + (swing * reach - bend * 3 * Math.abs(side)) * s * Math.sign(side || 1);
      const kneeY = hip + 7.5 * s - bend * 1.5 * s, footY = y - bend * 5 * s;
      c.strokeStyle = p.skin; c.lineWidth = 3.2 * s;
      c.beginPath(); c.moveTo(kneeX, kneeY); c.lineTo(footX, footY); c.stroke();
      c.strokeStyle = SHORTS[p.team]; c.lineWidth = 4.8 * s;
      c.beginPath(); c.moveTo(at, hip - s); c.lineTo(kneeX, kneeY - s); c.stroke();
    }
    const arms = () => {
      c.strokeStyle = p.skin; c.lineWidth = 2.8 * s;
      for (const arm of [-1, 1]) {
        const swing = Math.sin(p.stride + (arm > 0 ? 0 : Math.PI)) * pace;
        const shoulder = px + lean + arm * 5 * s;
        c.beginPath(); c.moveTo(shoulder, neck + 3 * s);
        if (joy || dive) c.lineTo(shoulder + arm * 4 * s, neck - 11 * s);
        else { c.lineTo(shoulder + (arm * 2 + swing * 3 * side) * s, neck + 8 * s); c.lineTo(shoulder + (arm * 1.5 + swing * 6 * side) * s, neck + (12 - Math.abs(swing) * 4) * s); }
        c.stroke();
      }
    };
    arms();
    c.fillStyle = p.keeper ? "#facc15" : SHIRTS[p.team];
    c.beginPath(); c.moveTo(px + lean - 5.5 * s, neck + 2 * s); c.quadraticCurveTo(px + lean, neck - 2 * s, px + lean + 5.5 * s, neck + 2 * s); c.lineTo(px + 4.8 * s, hip + s); c.lineTo(px - 4.8 * s, hip + s); c.closePath(); c.fill();
    this.drawHead(c, px + lean * 1.4, neck - 5 * s, s, p.skin, p.hair, p.longHair, side);
    c.restore();
  }

  private drawBall(c: CanvasRenderingContext2D) {
    const { px, py, scale: s } = project(this.ball.x, Math.max(0, this.ball.z));
    c.fillStyle = "rgba(8,20,12,.3)";
    c.beginPath(); c.ellipse(px, py, 4.5 * s, 1.6 * s, 0, 0, 7); c.fill();
    const y = py - 3.6 * s - this.ball.height * 13 * s;
    c.fillStyle = "#fff"; c.beginPath(); c.arc(px, y, 3.8 * s, 0, 7); c.fill();
    c.fillStyle = "#1e293b";
    const spin = (this.ball.x + this.ball.z) * 1.4;
    c.beginPath(); c.arc(px + Math.cos(spin) * 1.7 * s, y + Math.sin(spin) * 1.7 * s, 1.2 * s, 0, 7); c.fill();
  }
}
