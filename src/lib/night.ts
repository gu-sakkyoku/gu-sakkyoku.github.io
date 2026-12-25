/*
 * クリスマスアルバムの夜の絵です。レコードの溝の1本の線が盤を離れ、14曲ぶん14周のぼって、頂点の街灯まで届きます。
 *
 * - 再生した所までの灯りがともるので、ツリーはアルバム全体の再生バーです。
 * - まだの灯りは弱くともり、鳴っている音に反応します（下が低音、上が高音）。
 * - focus はカメラのピントです。1でツリーに合い、0でぼけて、点が丸い光になります。
 *
 * 雪とレコードは scripts/christmas-scene.py が描いた画像で、このファイルは光るものだけを canvas に描きます。
 * どちらも同じカメラ（高さ19度・距離6.4）で描いているので、片方だけ変えると灯りと盤がずれます。
 * 長さの単位は「レコードの半径 = 1」。x は右、y は上、z は手前です。
 * Reactや時計の都合は持たないので、サイトと、Remotionで作る告知動画の両方で同じ絵になります。
 */
export const TURNS = 14;

const TAU = Math.PI * 2;
const TILT = (19 / 180) * Math.PI;
const FAR = 6.4;
const SIN = Math.sin(TILT);
const COS = Math.cos(TILT);
/** 星は、灯りの列のすぐ上に付きます。 */
const STAR = 0.03;
/** まだ再生していない灯りが、盤に映る明るさ。 */
const LOW = 0.2;
/** 灯りの間隔。 */
const GAP = 0.07;

export type View = {
  /** レコードの中心の位置（px）。 */
  x: number;
  y: number;
  /** レコードの半径（px）。 */
  unit: number;
  /** ツリーの高さ。 */
  tall: number;
  /** ピントが外れたときの、丸い光の半径。 */
  blur: number;
};

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** 毎回同じ絵になる乱数。読み込むたびに灯りや雪の位置が変わらないようにします。 */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/* ---------- カメラ ---------- */

/** 高さ y の点が、中心から画面で何 unit 上に見えるか。 */
const rise = (y: number) => (y * COS * FAR) / (FAR - y * SIN);
/** 盤の手前のふちが、中心から画面で何 unit 下に見えるか。 */
const FRONT = (SIN * FAR) / (FAR - COS);

function project(view: View, x: number, y: number, z: number) {
  const near = FAR / (FAR - (y * SIN + z * COS));
  return { x: view.x + x * view.unit * near, y: view.y - (y * COS - z * SIN) * view.unit * near, near };
}

/** 盤の上の円は、画面では正確な楕円になります。 */
function ring(view: View, radius: number): [number, number, number, number, number, number, number] {
  const front = project(view, 0, 0, radius).y;
  const back = project(view, 0, 0, -radius).y;
  const side = project(view, radius, 0, 0);
  const middle = (front + back) / 2;
  const half = (front - back) / 2;
  return [view.x, middle, (side.x - view.x) / Math.sqrt(1 - ((side.y - middle) / half) ** 2), half, 0, 0, TAU];
}

export const starOf = (view: View) => project(view, 0, view.tall + STAR, 0);

/** 星を top、盤の手前のふちを bottom に合わせます。横幅が足りないときは盤を小さくし、その分だけツリーの背を伸ばします。 */
export function standTree({ x, top, bottom, width, tall = 1.9, tallest = 2.6, blur = 0.088 }: {
  x: number; top: number; bottom: number; width: number; tall?: number; tallest?: number; blur?: number;
}): View {
  let unit = (bottom - top) / (rise(tall + STAR) + FRONT);
  const widest = width / 2.024;
  if (unit > widest) {
    unit = widest;
    const up = (bottom - top) / unit - FRONT;
    tall = Math.min(tallest, (up * FAR) / (COS * FAR + up * SIN) - STAR);
  }
  // それでも高さが余る縦長の画面では、手前の雪を広めに残して、全体を少し上げます。
  const spare = bottom - top - (rise(tall + STAR) + FRONT) * unit;
  return { x, y: bottom - spare * 0.45 - FRONT * unit, unit, tall, blur };
}

/* ---------- 溝からツリーへのぼる線 ---------- */

/** at はアルバムの位置（0〜1）。いちばん外の溝から離れて、もみの木の輪郭をのぼります。 */
function pathAt(at: number) {
  const tree = 0.87 * (1 - at) ** 1.05 + 0.012;
  return { radius: mix(0.945, tree, smooth(0, 0.075, at)), height: at ** 1.03 };
}

type Light = {
  angle: number; at: number;
  /** 明るさと色のばらつき（0〜1）。 */
  seed: number;
  size: number; phase: number; sway: number;
  /** ぼけたときに丸い光になる灯り。全部を丸くすると重なって霧になるので、数個に1つだけです。 */
  stands: boolean;
};

/** 輪の大きさに関係なく、同じ間隔で並べます。 */
function hangLights(): Light[] {
  const random = seeded(1224);
  const lights: Light[] = [];
  const total = TURNS * TAU;
  for (let angle = 0; angle < total;) {
    const at = angle / total;
    const big = random();
    lights.push({
      angle, at, seed: random(), size: big > 0.9 ? 1.5 : 0.72 + random() * 0.5,
      phase: random() * TAU, sway: (random() - 0.5) * 0.018, stands: false,
    });
    angle += Math.min(0.62, (GAP * (0.85 + random() * 0.3)) / Math.max(0.05, pathAt(at).radius));
  }
  const pick = seeded(77);
  for (let i = 0; i < lights.length; i += 5) lights[Math.min(lights.length - 1, i + Math.floor(pick() * 5))].stands = true;
  return lights;
}

/* ---------- 先に1度だけ描いておく部品 ---------- */

function paint(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  return canvas;
}

/** 真ん中から外へ色が変わる丸。stops は [位置, 色, 濃さ] です。 */
const round = (size: number, stops: [number, string, number][]) => paint(size, size, (context) => {
  const half = size / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  for (const [at, colour, alpha] of stops) gradient.addColorStop(at, `rgb(${colour} / ${alpha})`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
});

/** ピントの合った灯り：白く飛んだ芯と、琥珀色のにじみ。 */
const bulb = (core: string, halo: string) => round(128, [
  [0, core, 1], [0.07, core, 1], [0.115, halo, 0.72], [0.19, halo, 0.34], [0.32, halo, 0.13], [0.58, halo, 0.034], [1, halo, 0],
]);

/** ピントの外れた灯り：ぼかしではなく、明るさのそろった丸。ふちだけがわずかに明るくなります。 */
const bokeh = (core: string, halo: string) => round(192, [
  [0, halo, 0.7], [0.55, halo, 0.72], [0.8, halo, 0.8], [0.88, core, 0.86], [0.93, halo, 0.56], [0.97, halo, 0.16], [1, halo, 0],
]);

/** 輪郭のなくなった明かり。歌詞の背景では、丸のふちが文字に重なって読みにくいので、こちらへ溶かします。
 *  夜空の青に薄く重ねても灰色に濁らないよう、丸い光より濃い色を使います。 */
const glow = (colour: string) => round(96, [[0, colour, 0.6], [0.22, colour, 0.48], [0.5, colour, 0.2], [0.76, colour, 0.05], [1, colour, 0]]);

/** ジャケットの写真と同じ、斜めに流れて写った雪。2つに切れたものも混ぜます。 */
function streaks() {
  const random = seeded(12);
  return Array.from({ length: 8 }, (_, kind) => paint(64, 24, (context) => {
    context.lineCap = "round";
    const broken = kind > 4;
    for (let i = 0; i < (broken ? 2 : 1); i++) {
      const x = broken ? 10 + i * 24 : 13;
      const y = 12 + (random() - 0.5) * 5;
      const end = x + (broken ? 13 : 36) * (0.85 + random() * 0.25);
      const drop = (random() - 0.5) * 2.5;
      const width = 3 + random() * 2;
      for (const [wider, alpha] of [[7, 0.07], [3.5, 0.16], [0, 0.92]]) {
        context.strokeStyle = `rgb(255 247 236 / ${alpha})`;
        context.lineWidth = width + wider;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(end, y + drop);
        context.stroke();
      }
    }
  }));
}

function paintSprites() {
  return {
    bulbs: [bulb("255 246 226", "255 188 104"), bulb("255 238 206", "255 164 76"), bulb("255 251 240", "255 212 150")],
    ember: bulb("255 206 140", "255 138 52"),
    // 暗い丸ほど赤く。同じ色を薄くするだけだと、夜空の上では茶色く濁ります。
    discs: [bokeh("255 222 160", "255 192 102"), bokeh("255 200 128", "255 164 70"), bokeh("255 160 84", "255 118 34")],
    glows: [glow("255 164 48"), glow("255 124 30"), glow("226 62 34")],
    haze: round(256, [[0, "255 176 92", 0.17], [0.55, "255 170 90", 0.07], [1, "255 170 90", 0]]),
    // 街灯のまわりの、雪に広がる明るさ。
    halo: round(256, [[0, "255 208 158", 0.3], [0.16, "255 208 158", 0.16], [0.42, "240 200 168", 0.055], [0.72, "220 196 190", 0.014], [1, "210 196 200", 0]]),
    streaks: streaks(),
    // 手前を横切る、ピントの外れた雪。
    near: round(96, [[0, "236 238 248", 0.5], [0.62, "236 238 248", 0.46], [0.88, "236 238 248", 0.2], [1, "236 238 248", 0]]),
  };
}
let sprites: ReturnType<typeof paintSprites> | undefined;

type Flake = { x: number; y: number; close: boolean; size: number; speed: number; kind: number; sway: number; turn: number; lit: number };

/* ---------- 絵 ---------- */

export class Night {
  /** ピント。1でツリー、0で手前（ツリーは丸い光になります）。 */
  focus = 1;
  /** ぼけた丸い光を、輪郭のない明かりに溶かす度合い（0〜1）。 */
  melt = 0;
  /** アルバムのどこまで再生したか（0〜1）。 */
  heard = 1;
  /** レコードとツリーの回転（ラジアン）。 */
  spin = 0.6;
  /** 雪の見え方（0〜1）。 */
  snow = 1;
  /** 雪の降る範囲（px）。外では soft の幅で消え、白い点が文字の一部に見えるのを防ぎます。 */
  sky = { left: -99, top: -99, right: Infinity, bottom: Infinity, soft: 40 };
  /** 上端から、この高さ（px）で夜に溶かします。スマホの時計の帯との境目で、光の筋が切れて見えないようにします。 */
  brim = 0;
  /** 灯りの強さ。一時停止すると下がります。 */
  power = 1;
  /** 音の大きさ。低音から高音の順で、下の灯りから上の灯りに対応します。 */
  bands: Float32Array | undefined;
  view: View = { x: 0, y: 0, unit: 0, tall: 1.9, blur: 0.088 };

  private context: CanvasRenderingContext2D;
  private lights: Light[];
  private flakes: Flake[] = [];
  private width = 0;
  private height = 0;
  private scale = 1;
  private clock = 3;
  private random = seeded(7);
  private small?: HTMLCanvasElement;
  private tiny?: HTMLCanvasElement;

  /**
   * scene は、雪とレコードのある場面かどうかです（アルバムの紙面では、ぼけた灯りだけを描きます）。
   * star は頂点の街灯の絵。読み込み前でも、ほかの灯りはそのまま描けます。
   */
  constructor(private canvas: HTMLCanvasElement, private options: { scene: boolean; star?: HTMLImageElement }) {
    this.context = canvas.getContext("2d")!;
    this.lights = hangLights();
    sprites ??= paintSprites();
  }

  /** 表示の大きさに合わせて描く面を作り直します。隠れていて大きさがないときは何もしません。 */
  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width === this.width && height === this.height && this.scale === this.fineness()) return;
    // スマホのアドレスバーの出し入れで高さだけが変わったときは、雪を降らせ直しません。
    const isNewWidth = width !== this.width;
    Object.assign(this, { width, height });
    this.stretch();
    if (this.options.scene && isNewWidth) this.flakes = this.scatter();
  }

  /** 溶けきって輪郭のない絵は、粗く描いて引き伸ばしても同じに見えます。描く量は25分の1で済みます。 */
  private fineness() {
    return this.melt === 1 ? 0.4 : Math.min(2, window.devicePixelRatio || 1);
  }

  private stretch() {
    this.scale = this.fineness();
    this.canvas.width = Math.round(this.width * this.scale);
    this.canvas.height = Math.round(this.height * this.scale);
  }

  private scatter(): Flake[] {
    const { width, height } = this;
    const random = seeded(2026);
    const count = Math.round(clamp((width * height) / 2900, 90, 420));
    return Array.from({ length: count }, (_, i) => {
      // ほとんどは遠くの小さな雪。数粒だけがレンズのすぐ前を通り、大きくぼけます。
      const close = i < count * 0.03;
      const near = close ? 0.6 + random() * 0.4 : random() ** 3;
      return {
        x: random() * width, y: random() * height, close, size: close ? 12 + random() * 18 : 6.5 + near * 15 + random() * 3,
        speed: 34 + near * 120, kind: Math.floor(random() * 8), sway: random() * TAU, turn: 0.8 + (random() - 0.5) * 0.24, lit: 0.45 + random() * 0.55,
      };
    });
  }

  /** 秒数ぶん動かします。speed を0へ近づけると、灯りと雪がゆっくり止まります。 */
  step(seconds: number, speed = 1) {
    const elapsed = seconds * speed;
    this.clock += elapsed;
    this.spin += elapsed * 0.21;
    for (const flake of this.flakes) {
      flake.sway += elapsed * 1.3;
      flake.y += flake.speed * elapsed;
      flake.x += (flake.speed * 0.95 + Math.sin(flake.sway) * 9) * elapsed;
      if (flake.y > this.height + 30) { flake.y = -30; flake.x = this.random() * this.width * 1.6 - this.width * 0.6; }
      if (flake.x > this.width + 30) flake.x = -30;
    }
  }

  private place(light: Light, up = 1) {
    const { radius, height } = pathAt(light.at);
    const angle = light.angle - this.spin; // レコードと同じ、時計回り。
    const r = radius + light.sway;
    const front = Math.cos(angle);
    return { light, front, ...project(this.view, Math.sin(angle) * r, height * this.view.tall * up + light.sway * 0.6, front * r) };
  }

  private loudness(at: number) {
    const { bands } = this;
    if (!bands) return 0;
    const place = at * (bands.length - 1);
    const low = Math.floor(place);
    return mix(bands[low], bands[Math.min(bands.length - 1, low + 1)], place - low);
  }

  draw() {
    const { context, view, focus, width, height } = this;
    if (!width || !height || !(view.unit > 0)) return;
    if (this.scale !== this.fineness()) this.stretch();
    const sharp = smooth(0.55, 1, focus);
    context.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    context.clearRect(0, 0, width, height);

    this.drawHaze(Math.max(sharp, 1 - focus));
    if (this.options.scene && sharp > 0) this.drawReflections(sharp);
    // 奥の灯り、柱、手前の灯りの順に重ねます。
    const lights = this.lights.map((light) => this.place(light));
    this.drawWire(false);
    this.drawLights(lights.filter(({ front }) => front < 0), sharp);
    this.drawPole();
    this.drawWire(true);
    this.drawLights(lights.filter(({ front }) => front >= 0), sharp);
    if (this.options.scene && sharp > 0) this.bloom(sharp);
    this.drawStar();
    if (this.options.scene && this.snow > 0) this.drawSnow();
    context.globalAlpha = 1;
    if (this.brim) {
      const fade = context.createLinearGradient(0, 0, 0, this.brim);
      fade.addColorStop(0, "#000");
      fade.addColorStop(1, "transparent");
      context.globalCompositeOperation = "destination-out";
      context.fillStyle = fade;
      context.fillRect(0, 0, width, this.brim);
    }
    context.globalCompositeOperation = "source-over";
  }

  private drawLights(lights: ReturnType<Night["place"]>[], sharp: number) {
    const { context, view: { unit, blur }, focus, power, melt } = this;
    const { bulbs, ember, discs, glows } = sprites!;
    context.globalCompositeOperation = "lighter";
    for (const { light, x, y, near, front } of lights) {
      const ahead = this.heard - light.at;
      const lit = ahead >= 0;
      const depth = 0.4 + 0.6 * smooth(-0.9, 0.6, front);
      if (sharp < 1 && light.stands) {
        const radius = unit * (blur * (0.86 + 0.24 * light.seed) * (0.84 + 0.22 * front) * (1 - focus) + 0.01);
        const strength = clamp((0.46 + 0.5 * light.seed) * (0.5 + 0.5 * depth) * (1 - sharp) * (lit ? power : 0.4 + 0.5 * this.loudness(light.at)));
        const colour = lit && light.seed > 0.66 ? 0 : lit && light.seed > 0.26 ? 1 : 2;
        // 足し算で重ねると、重なった所がレモン色になります。
        context.globalCompositeOperation = "screen";
        if (melt < 1) {
          context.globalAlpha = strength * (1 - melt);
          context.drawImage(discs[colour], x - radius, y - radius, radius * 2, radius * 2);
        }
        if (melt > 0) {
          const wide = radius * 1.9;
          context.globalAlpha = strength * melt * 0.66;
          context.drawImage(glows[colour], x - wide, y - wide, wide * 2, wide * 2);
        }
        context.globalCompositeOperation = "lighter";
      }
      if (!sharp) continue;
      if (lit) {
        // いま再生している所の灯りだけ、ひときわ明るくします。
        const head = this.heard < 1 ? Math.exp(-ahead * 260) : 0;
        const twinkle = 0.86 + 0.14 * Math.sin(this.clock * (0.7 + light.seed) + light.phase);
        const radius = unit * 0.055 * light.size * near * (1 + head * 1.6);
        context.globalAlpha = clamp(depth * twinkle + head) * sharp * power;
        context.drawImage(bulbs[light.seed < 0.6 ? 0 : light.seed < 0.82 ? 1 : 2], x - radius, y - radius, radius * 2, radius * 2);
      } else {
        const loud = this.loudness(light.at);
        const radius = unit * (0.036 + 0.024 * loud) * light.size * near;
        context.globalAlpha = clamp(depth * (0.44 + 0.62 * loud)) * sharp;
        context.drawImage(loud > 0.6 ? bulbs[1] : ember, x - radius, y - radius, radius * 2, radius * 2);
      }
    }
    context.globalCompositeOperation = "source-over";
  }

  private drawWire(front: boolean) {
    const { context, focus, view } = this;
    if (focus < 0.4) return;
    context.lineWidth = Math.max(0.6, view.unit * 0.0026);
    context.beginPath();
    let drawing = false;
    for (let angle = 0; angle <= TURNS * TAU; angle += 0.12) {
      const { radius, height } = pathAt(angle / (TURNS * TAU));
      const turned = angle - this.spin;
      const z = Math.cos(turned);
      if ((z >= 0) !== front) { drawing = false; continue; }
      const point = project(view, Math.sin(turned) * radius, height * view.tall, z * radius);
      if (drawing) context.lineTo(point.x, point.y);
      else context.moveTo(point.x, point.y);
      drawing = true;
    }
    context.globalAlpha = smooth(0.4, 1, focus);
    context.strokeStyle = front ? "rgb(236 196 142 / 20%)" : "rgb(214 170 118 / 10%)";
    context.stroke();
  }

  private drawPole() {
    const { context, focus, view } = this;
    if (focus < 0.2) return;
    const foot = project(view, 0, 0, 0);
    const top = starOf(view);
    const metal = context.createLinearGradient(0, foot.y, 0, top.y);
    metal.addColorStop(0, "rgb(122 104 82 / 75%)");
    metal.addColorStop(0.35, "rgb(96 88 84 / 50%)");
    metal.addColorStop(0.8, "rgb(140 126 112 / 50%)");
    metal.addColorStop(1, "rgb(255 224 176 / 90%)");
    context.globalAlpha = smooth(0.2, 1, focus);
    context.fillStyle = metal;
    context.beginPath();
    context.moveTo(foot.x - view.unit * 0.0085, foot.y);
    context.lineTo(top.x - view.unit * 0.004, top.y);
    context.lineTo(top.x + view.unit * 0.004, top.y);
    context.lineTo(foot.x + view.unit * 0.0085, foot.y);
    context.fill();
  }

  private drawStar() {
    const { context, focus, view } = this;
    const top = starOf(view);
    const soft = 1 - focus;
    context.globalCompositeOperation = "lighter";
    if (soft > 0.02) {
      const radius = view.unit * view.blur * 1.9 * soft;
      context.globalAlpha = 0.95 * smooth(0, 0.7, soft) * (1 - this.melt);
      context.drawImage(sprites!.discs[0], top.x - radius, top.y - radius, radius * 2, radius * 2);
    }
    if (this.options.star?.naturalWidth) {
      const bass = this.bands ? (this.bands[1] + this.bands[2] + this.bands[3]) / 3 : 0;
      const size = view.unit * 2.6 * (1 + bass * 0.07);
      context.globalAlpha = smooth(0.15, 1, focus);
      context.drawImage(sprites!.halo, top.x - size * 0.42, top.y - size * 0.42, size * 0.84, size * 0.84);
      context.drawImage(this.options.star, top.x - size / 2, top.y - size / 2, size, size);
    }
    context.globalCompositeOperation = "source-over";
  }

  /** 盤に映る灯り。細かい溝は光を中心へ向かう向きに引き伸ばすので、扇のように並びます。 */
  private drawReflections(amount: number) {
    const { context, view } = this;
    context.save();
    context.beginPath();
    context.ellipse(...ring(view, 0.95));
    context.ellipse(...ring(view, 0.336));
    context.clip("evenodd");
    context.globalCompositeOperation = "lighter";
    for (const light of this.lights) {
      if (light.at > 0.36) break;
      const mirror = this.place(light, -0.95);
      const toCentre = Math.atan2(view.y - mirror.y, view.x - mirror.x);
      context.globalAlpha = 0.42 * (light.at <= this.heard ? this.power : LOW) * (1 - light.at / 0.36) ** 1.2 * (0.45 + 0.55 * smooth(-1, 1, mirror.front)) * amount;
      context.save();
      context.translate(mirror.x, mirror.y);
      context.rotate(toCentre);
      context.drawImage(sprites!.bulbs[1], -view.unit * 0.13, -view.unit * 0.032, view.unit * 0.26, view.unit * 0.064);
      context.restore();
    }
    context.restore();
  }

  /** ツリーの内側に舞う雪が、灯りを受けてほのかに明るくなります。 */
  private drawHaze(amount: number) {
    if (!amount) return;
    const { context, view } = this;
    const reach = 0.24 + this.heard * 0.76;
    const middle = project(view, 0, view.tall * reach * 0.42, 0);
    const wide = view.unit * 1.12;
    const high = wide * (0.36 + reach * 0.75);
    context.globalAlpha = amount * this.power;
    context.drawImage(sprites!.haze, middle.x - wide, middle.y - high, wide * 2, high * 2);
  }

  /** レンズの中のにじみ。描いた絵を縮めて、薄く重ね直します。 */
  private bloom(amount: number) {
    const { context, canvas, width, height } = this;
    const small = this.small ??= paint(1, 1, () => {});
    const tiny = this.tiny ??= paint(1, 1, () => {});
    const w = Math.ceil(width / 3);
    const h = Math.ceil(height / 3);
    if (small.width !== w || small.height !== h) {
      Object.assign(small, { width: w, height: h });
      Object.assign(tiny, { width: Math.ceil(w / 4), height: Math.ceil(h / 4) });
    }
    const first = small.getContext("2d")!;
    const second = tiny.getContext("2d")!;
    first.clearRect(0, 0, w, h);
    first.drawImage(canvas, 0, 0, w, h);
    second.clearRect(0, 0, tiny.width, tiny.height);
    second.drawImage(small, 0, 0, tiny.width, tiny.height);
    context.globalCompositeOperation = "lighter";
    context.imageSmoothingQuality = "high";
    context.globalAlpha = 0.5 * amount;
    context.drawImage(tiny, 0, 0, width, height);
    context.globalCompositeOperation = "source-over";
  }

  private drawSnow() {
    const { context, view: { x, y, unit, tall } } = this;
    const top = starOf(this.view);
    const middle = y - tall * unit * 0.32;
    const { left, right, bottom, soft, top: ceiling } = this.sky;
    for (const flake of this.flakes) {
      const inside = clamp(Math.min(flake.x - left, right - flake.x, flake.y - ceiling, bottom - flake.y) / soft);
      if (!inside) continue;
      // 雪は、届いている光の分だけ明るく見えます。
      const far = Math.min(Math.hypot(flake.x - top.x, flake.y - top.y) / (unit * 1.9), Math.hypot((flake.x - x) * 1.1, flake.y - middle) / (unit * 2.3));
      const bright = inside * this.snow * mix(1, 0.26, smooth(0.1, 1, far)) * flake.lit;
      const { size } = flake;
      if (flake.close) {
        context.globalAlpha = bright * 0.24;
        context.drawImage(sprites!.near, flake.x - size / 2, flake.y - size / 2, size, size);
        continue;
      }
      context.globalAlpha = bright;
      context.save();
      context.translate(flake.x, flake.y);
      context.rotate(flake.turn);
      context.drawImage(sprites!.streaks[flake.kind], -size / 2, -size * 0.1875, size, size * 0.375);
      context.restore();
    }
  }
}
