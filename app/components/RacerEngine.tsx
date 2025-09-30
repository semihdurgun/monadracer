import { GameEventTracker } from './GameEventTracker';

export interface GameStats {
  speed: number;
  currentLapTime: number;
  lastLapTime: number;
  fastLapTime: number;
  score: number;
  lives: number;
  isGameOver: boolean;
}

export interface GameSettings {
  resolution?: string;
  lanes?: number;
  roadWidth?: number;
  cameraHeight?: number;
  drawDistance?: number;
  fieldOfView?: number;
  fogDensity?: number;
  width?: number;
  height?: number;
}

// Constants
const KEY = {
  LEFT: 37,
  UP: 38,
  RIGHT: 39,
  DOWN: 40,
  A: 65,
  D: 68,
  S: 83,
  W: 87
};

const COLORS = {
  SKY: '#72D7EE',
  TREE: '#005108',
  FOG: '#005108',
  LIGHT: { road: '#6B6B6B', grass: '#10AA10', rumble: '#555555', lane: '#CCCCCC' },
  DARK: { road: '#696969', grass: '#009A00', rumble: '#BBBBBB' },
  START: { road: 'white', grass: 'white', rumble: 'white' },
  FINISH: { road: 'black', grass: 'black', rumble: 'black' }
};

const BACKGROUND = {
  HILLS: { x: 5, y: 5, w: 1280, h: 480 },
  SKY: { x: 5, y: 495, w: 1280, h: 480 },
  TREES: { x: 5, y: 985, w: 1280, h: 480 }
};

const SPRITES = {
  PALM_TREE: { x: 5, y: 5, w: 215, h: 540 },
  BILLBOARD08: { x: 230, y: 5, w: 385, h: 265 },
  TREE1: { x: 625, y: 5, w: 360, h: 360 },
  DEAD_TREE1: { x: 5, y: 555, w: 135, h: 332 },
  BILLBOARD09: { x: 150, y: 555, w: 328, h: 282 },
  BOULDER3: { x: 230, y: 280, w: 320, h: 220 },
  COLUMN: { x: 995, y: 5, w: 200, h: 315 },
  BILLBOARD01: { x: 625, y: 375, w: 300, h: 170 },
  BILLBOARD06: { x: 488, y: 555, w: 298, h: 190 },
  BILLBOARD05: { x: 5, y: 897, w: 298, h: 190 },
  BILLBOARD07: { x: 313, y: 897, w: 298, h: 190 },
  BOULDER2: { x: 621, y: 897, w: 298, h: 140 },
  TREE2: { x: 1205, y: 5, w: 282, h: 295 },
  BILLBOARD04: { x: 1205, y: 310, w: 268, h: 170 },
  DEAD_TREE2: { x: 1205, y: 490, w: 150, h: 260 },
  BOULDER1: { x: 1205, y: 760, w: 168, h: 248 },
  BUSH1: { x: 5, y: 1097, w: 240, h: 155 },
  CACTUS: { x: 929, y: 897, w: 235, h: 118 },
  BUSH2: { x: 255, y: 1097, w: 232, h: 152 },
  BILLBOARD03: { x: 5, y: 1262, w: 230, h: 220 },
  BILLBOARD02: { x: 245, y: 1262, w: 215, h: 220 },
  STUMP: { x: 995, y: 330, w: 195, h: 140 },
  SEMI: { x: 1365, y: 490, w: 122, h: 144 },
  TRUCK: { x: 1365, y: 644, w: 100, h: 78 },
  CAR03: { x: 1383, y: 760, w: 88, h: 55 },
  CAR02: { x: 1383, y: 825, w: 80, h: 59 },
  CAR04: { x: 1383, y: 894, w: 80, h: 57 },
  CAR01: { x: 1205, y: 1018, w: 80, h: 56 },
  PLAYER_UPHILL_LEFT: { x: 1383, y: 961, w: 80, h: 45 },
  PLAYER_UPHILL_STRAIGHT: { x: 1295, y: 1018, w: 80, h: 45 },
  PLAYER_UPHILL_RIGHT: { x: 1385, y: 1018, w: 80, h: 45 },
  PLAYER_LEFT: { x: 995, y: 480, w: 80, h: 41 },
  PLAYER_STRAIGHT: { x: 1085, y: 480, w: 80, h: 41 },
  PLAYER_RIGHT: { x: 995, y: 531, w: 80, h: 41 }
};

// Add sprite collections
(SPRITES as any).SCALE = 0.3 * (1 / SPRITES.PLAYER_STRAIGHT.w);
(SPRITES as any).BILLBOARDS = [SPRITES.BILLBOARD01, SPRITES.BILLBOARD02, SPRITES.BILLBOARD03, SPRITES.BILLBOARD04, SPRITES.BILLBOARD05, SPRITES.BILLBOARD06, SPRITES.BILLBOARD07, SPRITES.BILLBOARD08, SPRITES.BILLBOARD09];
(SPRITES as any).PLANTS = [SPRITES.TREE1, SPRITES.TREE2, SPRITES.DEAD_TREE1, SPRITES.DEAD_TREE2, SPRITES.PALM_TREE, SPRITES.BUSH1, SPRITES.BUSH2, SPRITES.CACTUS, SPRITES.STUMP, SPRITES.BOULDER1, SPRITES.BOULDER2, SPRITES.BOULDER3];
(SPRITES as any).CARS = [SPRITES.CAR01, SPRITES.CAR02, SPRITES.CAR03, SPRITES.CAR04, SPRITES.SEMI, SPRITES.TRUCK];
(SPRITES as any).OBSTACLES = [SPRITES.STUMP];

// Utility functions
class Util {
  static timestamp(): number {
    return new Date().getTime();
  }

  static toInt(obj: any, def: number = 0): number {
    if (obj !== null) {
      const x = parseInt(obj, 10);
      if (!isNaN(x)) return x;
    }
    return Util.toInt(def, 0);
  }

  static toFloat(obj: any, def: number = 0.0): number {
    if (obj !== null) {
      const x = parseFloat(obj);
      if (!isNaN(x)) return x;
    }
    return Util.toFloat(def, 0.0);
  }

  static limit(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(value, max));
  }

  static randomInt(min: number, max: number): number {
    return Math.round(Util.interpolate(min, max, Math.random()));
  }

  static randomChoice<T>(options: T[]): T {
    return options[Util.randomInt(0, options.length - 1)];
  }

  static percentRemaining(n: number, total: number): number {
    return (n % total) / total;
  }

  static accelerate(v: number, accel: number, dt: number): number {
    return v + (accel * dt);
  }

  static interpolate(a: number, b: number, percent: number): number {
    return a + (b - a) * percent;
  }

  static easeIn(a: number, b: number, percent: number): number {
    return a + (b - a) * Math.pow(percent, 2);
  }

  static easeOut(a: number, b: number, percent: number): number {
    return a + (b - a) * (1 - Math.pow(1 - percent, 2));
  }

  static easeInOut(a: number, b: number, percent: number): number {
    return a + (b - a) * ((-Math.cos(percent * Math.PI) / 2) + 0.5);
  }

  static exponentialFog(distance: number, density: number): number {
    return 1 / (Math.pow(Math.E, (distance * distance * density)));
  }

  static increase(start: number, increment: number, max: number): number {
    let result = start + increment;
    while (result >= max) result -= max;
    while (result < 0) result += max;
    return result;
  }

  static project(p: any, cameraX: number, cameraY: number, cameraZ: number, cameraDepth: number, width: number, height: number, roadWidth: number) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = (p.world.y || 0) - cameraY;
    p.camera.z = (p.world.z || 0) - cameraZ;
    p.screen.scale = cameraDepth / p.camera.z;
    p.screen.x = Math.round((width / 2) + (p.screen.scale * p.camera.x * width / 2));
    p.screen.y = Math.round((height / 2) - (p.screen.scale * p.camera.y * height / 2));
    p.screen.w = Math.round((p.screen.scale * roadWidth * width / 2));
  }

  static overlap(x1: number, w1: number, x2: number, w2: number, percent: number = 1): boolean {
    const half = percent / 2;
    const min1 = x1 - (w1 * half);
    const max1 = x1 + (w1 * half);
    const min2 = x2 - (w2 * half);
    const max2 = x2 + (w2 * half);
    return !((max1 < min2) || (min1 > max2));
  }
}

// Render utilities
class Render {
  static polygon(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();
  }

  static segment(ctx: CanvasRenderingContext2D, width: number, lanes: number, x1: number, y1: number, w1: number, x2: number, y2: number, w2: number, fog: number, color: any) {
    const r1 = Render.rumbleWidth(w1, lanes);
    const r2 = Render.rumbleWidth(w2, lanes);
    const l1 = Render.laneMarkerWidth(w1, lanes);
    const l2 = Render.laneMarkerWidth(w2, lanes);

    ctx.fillStyle = color.grass;
    ctx.fillRect(0, y2, width, y1 - y2);

    Render.polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, color.rumble);
    Render.polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, color.rumble);
    Render.polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, color.road);

    if (color.lane) {
      const lanew1 = w1 * 2 / lanes;
      const lanew2 = w2 * 2 / lanes;
      let lanex1 = x1 - w1 + lanew1;
      let lanex2 = x2 - w2 + lanew2;
      for (let lane = 1; lane < lanes; lanex1 += lanew1, lanex2 += lanew2, lane++) {
        Render.polygon(ctx, lanex1 - l1 / 2, y1, lanex1 + l1 / 2, y1, lanex2 + l2 / 2, y2, lanex2 - l2 / 2, y2, color.lane);
      }
    }

    Render.fog(ctx, 0, y1, width, y2 - y1, fog);
  }

  static background(ctx: CanvasRenderingContext2D, background: HTMLImageElement, width: number, height: number, layer: any, rotation: number, offset: number) {
    rotation = rotation || 0;
    offset = offset || 0;

    const imageW = layer.w / 2;
    const imageH = layer.h;

    const sourceX = layer.x + Math.floor(layer.w * rotation);
    const sourceY = layer.y;
    const sourceW = Math.min(imageW, layer.x + layer.w - sourceX);
    const sourceH = imageH;

    const destX = 0;
    const destY = offset;
    const destW = Math.floor(width * (sourceW / imageW));
    const destH = height;

    ctx.drawImage(background, sourceX, sourceY, sourceW, sourceH, destX, destY, destW, destH);
    if (sourceW < imageW) {
      ctx.drawImage(background, layer.x, sourceY, imageW - sourceW, sourceH, destW - 1, destY, width - destW, destH);
    }
  }

  static sprite(ctx: CanvasRenderingContext2D, width: number, height: number, resolution: number, roadWidth: number, sprites: HTMLImageElement, sprite: any, scale: number, destX: number, destY: number, offsetX: number = 0, offsetY: number = 0, clipY?: number) {
    const destW = (sprite.w * scale * width / 2) * ((SPRITES as any).SCALE * roadWidth);
    const destH = (sprite.h * scale * width / 2) * ((SPRITES as any).SCALE * roadWidth);

    destX = destX + (destW * offsetX);
    destY = destY + (destH * offsetY);

    const clipH = clipY ? Math.max(0, destY + destH - clipY) : 0;
    if (clipH < destH) {
      ctx.drawImage(sprites, sprite.x, sprite.y, sprite.w, sprite.h - (sprite.h * clipH / destH), destX, destY, destW, destH - clipH);
    }
  }

  static player(ctx: CanvasRenderingContext2D, width: number, height: number, resolution: number, roadWidth: number, sprites: HTMLImageElement, speedPercent: number, scale: number, destX: number, destY: number, steer: number, updown: number) {
    const bounce = (1.5 * Math.random() * speedPercent * resolution) * Util.randomChoice([-1, 1]);
    let sprite;
    if (steer < 0) {
      sprite = (updown > 0) ? SPRITES.PLAYER_UPHILL_LEFT : SPRITES.PLAYER_LEFT;
    } else if (steer > 0) {
      sprite = (updown > 0) ? SPRITES.PLAYER_UPHILL_RIGHT : SPRITES.PLAYER_RIGHT;
    } else {
      sprite = (updown > 0) ? SPRITES.PLAYER_UPHILL_STRAIGHT : SPRITES.PLAYER_STRAIGHT;
    }

    Render.sprite(ctx, width, height, resolution, roadWidth, sprites, sprite, scale, destX, destY + bounce, -0.5, -1);
  }

  static fog(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, fog: number) {
    if (fog < 1) {
      ctx.globalAlpha = (1 - fog);
      ctx.fillStyle = COLORS.FOG;
      ctx.fillRect(x, y, width, height);
      ctx.globalAlpha = 1;
    }
  }

  static rumbleWidth(projectedRoadWidth: number, lanes: number): number {
    return projectedRoadWidth / Math.max(6, 2 * lanes);
  }

  static laneMarkerWidth(projectedRoadWidth: number, lanes: number): number {
    return projectedRoadWidth / Math.max(32, 8 * lanes);
  }
}

export class RacerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animationId: number = 0;
  private eventTracker: GameEventTracker;
  
  // Game state
  private fps = 60;
  private step = 1 / 60;
  private width = 1024;
  private height = 768;
  
  // Score and lives system
  private score = 0;
  private lives = 3;
  private isGameOver = false;
  private lastScorePosition = 0;
  private lanesReduced = false; // Track if lanes have been reduced
  
  // Game variables
  private segments: any[] = [];
  private cars: any[] = [];
  private background: HTMLImageElement | null = null;
  private sprites: HTMLImageElement | null = null;
  private resolution = 1;
  private roadWidth = 2000;
  private segmentLength = 200;
  private rumbleLength = 3;
  private trackLength = 0;
  private lanes = 4; // Start with 4 lanes
  private fieldOfView = 100;
  private cameraHeight = 1000;
  private cameraDepth = 0;
  private drawDistance = 300;
  private playerX = 0;
  private playerZ = 0;
  private fogDensity = 5;
  private position = 0;
  private speed = 0;
  private maxSpeed = 0;
  private accel = 0;
  private breaking = 0;
  private decel = 0;
  private offRoadDecel = 0;
  private offRoadLimit = 0;
  private totalCars = 200;
  private currentLapTime = 0;
  private lastLapTime = 0;
  private fastLapTime = 0;
  
  // Background offsets
  private skyOffset = 0;
  private hillOffset = 0;
  private treeOffset = 0;
  
  // Input state
  private keyLeft = false;
  private keyRight = false;
  private keyFaster = false;
  private keySlower = false;
  
  // FPS tracking
  private fpsCounter = 0;
  private fpsTime = 0;
  private lastTime = 0;
  
  // Callbacks
  public onStatsUpdate?: (stats: GameStats) => void;
  public onFpsUpdate?: (fps: number) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.eventTracker = new GameEventTracker();
    this.setupEventListeners();
  }

  private setupEventListeners() {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.keyCode) {
        case KEY.LEFT:
        case KEY.A:
          this.keyLeft = true;
          break;
        case KEY.RIGHT:
        case KEY.D:
          this.keyRight = true;
          break;
        case KEY.UP:
        case KEY.W:
          this.keyFaster = true;
          break;
        case KEY.DOWN:
        case KEY.S:
          this.keySlower = true;
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.keyCode) {
        case KEY.LEFT:
        case KEY.A:
          this.keyLeft = false;
          break;
        case KEY.RIGHT:
        case KEY.D:
          this.keyRight = false;
          break;
        case KEY.UP:
        case KEY.W:
          this.keyFaster = false;
          break;
        case KEY.DOWN:
        case KEY.S:
          this.keySlower = false;
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
  }

  async initialize(): Promise<void> {
    // Load images
    await this.loadImages();
    
    // Request secure session from server BEFORE starting game
    const sessionObtained = await this.eventTracker.requestSession();
    if (!sessionObtained) {
      throw new Error('Failed to obtain secure session from server');
    }
    
    this.reset();
    this.eventTracker.trackGameStart();
  }

  private async loadImages(): Promise<void> {
    return new Promise((resolve) => {
      let loadedCount = 0;
      const totalImages = 2;

      const onLoad = () => {
        loadedCount++;
        if (loadedCount === totalImages) {
          resolve();
        }
      };

      this.background = new Image();
      this.background.onload = onLoad;
      this.background.src = '/images/background.png';

      this.sprites = new Image();
      this.sprites.onload = onLoad;
      this.sprites.src = '/images/sprites.png';
    });
  }

  private reset(options: any = {}) {
    this.canvas.width = this.width = Util.toInt(options.width, this.width);
    this.canvas.height = this.height = Util.toInt(options.height, this.height);
    this.lanes = Util.toInt(options.lanes, this.lanes);
    this.roadWidth = Util.toInt(options.roadWidth, this.roadWidth);
    this.cameraHeight = Util.toInt(options.cameraHeight, this.cameraHeight);
    this.drawDistance = Util.toInt(options.drawDistance, this.drawDistance);
    this.fogDensity = Util.toInt(options.fogDensity, this.fogDensity);
    this.fieldOfView = Util.toInt(options.fieldOfView, this.fieldOfView);
    this.segmentLength = Util.toInt(options.segmentLength, this.segmentLength);
    this.rumbleLength = Util.toInt(options.rumbleLength, this.rumbleLength);
    
    this.cameraDepth = 1 / Math.tan((this.fieldOfView / 2) * Math.PI / 180);
    this.playerZ = (this.cameraHeight * this.cameraDepth);
    this.resolution = this.height / 480;
    
    this.maxSpeed = this.segmentLength / this.step;
    this.accel = this.maxSpeed / 5;
    this.breaking = -this.maxSpeed;
    this.decel = -this.maxSpeed / 5;
    this.offRoadDecel = -this.maxSpeed / 2;
    this.offRoadLimit = this.maxSpeed / 4;
    
    if (this.segments.length === 0 || options.segmentLength || options.rumbleLength) {
      this.resetRoad();
    }
  }

  private resetRoad() {
    this.segments = [];
    
    // Build a more complex road like the original
    this.addStraight(25);  // SHORT
    this.addLowRollingHills();
    this.addSCurves();
    this.addCurve(50, 4, 20);  // MEDIUM curve, MEDIUM hill, LOW hill
    this.addBumps();
    this.addLowRollingHills();
    this.addCurve(100, 4, 40);  // LONG*2 curve, MEDIUM curve, MEDIUM hill
    this.addStraight();
    this.addHill(50, 60);  // MEDIUM hill, HIGH hill
    this.addSCurves();
    this.addCurve(100, -4, 0);  // LONG curve, -MEDIUM curve, NONE hill
    this.addHill(100, 60);  // LONG hill, HIGH hill
    this.addCurve(100, 4, -20);  // LONG curve, MEDIUM curve, -LOW hill
    this.addBumps();
    this.addHill(100, -40);  // LONG hill, -MEDIUM hill
    this.addStraight();
    this.addSCurves();
    this.addDownhillToEnd();
    
    this.resetSprites();
    this.resetCars();
    
    // Mark start/finish segments
    const playerSegment = this.findSegment(this.playerZ);
    if (playerSegment && this.segments[playerSegment.index + 2]) {
      this.segments[playerSegment.index + 2].color = COLORS.START;
    }
    if (playerSegment && this.segments[playerSegment.index + 3]) {
      this.segments[playerSegment.index + 3].color = COLORS.START;
    }
    
    // Mark finish line
    for (let n = 0; n < this.rumbleLength; n++) {
      if (this.segments[this.segments.length - 1 - n]) {
        this.segments[this.segments.length - 1 - n].color = COLORS.FINISH;
      }
    }
    
    this.trackLength = this.segments.length * this.segmentLength;
  }

  private lastY(): number {
    return (this.segments.length === 0) ? 0 : this.segments[this.segments.length - 1].p2.world.y;
  }

  private addSegment(curve: number, y: number) {
    const n = this.segments.length;
    this.segments.push({
      index: n,
      p1: { world: { y: this.lastY(), z: n * this.segmentLength }, camera: {}, screen: {} },
      p2: { world: { y: y, z: (n + 1) * this.segmentLength }, camera: {}, screen: {} },
      curve: curve,
      sprites: [],
      cars: [],
      color: Math.floor(n / this.rumbleLength) % 2 ? COLORS.DARK : COLORS.LIGHT
    });
  }

  private addRoad(enter: number, hold: number, leave: number, curve: number, y: number) {
    const startY = this.lastY();
    const endY = startY + (Util.toInt(y, 0) * this.segmentLength);
    const total = enter + hold + leave;
    
    for (let n = 0; n < enter; n++) {
      this.addSegment(Util.easeIn(0, curve, n / enter), Util.easeInOut(startY, endY, n / total));
    }
    for (let n = 0; n < hold; n++) {
      this.addSegment(curve, Util.easeInOut(startY, endY, (enter + n) / total));
    }
    for (let n = 0; n < leave; n++) {
      this.addSegment(Util.easeInOut(curve, 0, n / leave), Util.easeInOut(startY, endY, (enter + hold + n) / total));
    }
  }

  private addStraight(num: number = 50) {
    this.addRoad(num, num, num, 0, 0);
  }

  private addHill(num: number = 50, height: number = 20) {
    this.addRoad(num, num, num, 0, height);
  }

  private addCurve(num: number = 50, curve: number = 2, height: number = 0) {
    this.addRoad(num, num, num, curve, height);
  }

  private addLowRollingHills(num: number = 25, height: number = 20) {
    this.addRoad(num, num, num, 0, height / 2);
    this.addRoad(num, num, num, 0, -height);
    this.addRoad(num, num, num, 2, height);  // EASY curve
    this.addRoad(num, num, num, 0, 0);
    this.addRoad(num, num, num, -2, height / 2);  // -EASY curve
    this.addRoad(num, num, num, 0, 0);
  }

  private addSCurves() {
    this.addRoad(50, 50, 50, -2, 0);    // MEDIUM, MEDIUM, MEDIUM, -EASY, NONE
    this.addRoad(50, 50, 50, 4, 40);    // MEDIUM, MEDIUM, MEDIUM, MEDIUM, MEDIUM
    this.addRoad(50, 50, 50, 2, -20);   // MEDIUM, MEDIUM, MEDIUM, EASY, -LOW
    this.addRoad(50, 50, 50, -2, 40);   // MEDIUM, MEDIUM, MEDIUM, -EASY, MEDIUM
    this.addRoad(50, 50, 50, -4, -40);  // MEDIUM, MEDIUM, MEDIUM, -MEDIUM, -MEDIUM
  }

  private addBumps() {
    this.addRoad(10, 10, 10, 0, 5);
    this.addRoad(10, 10, 10, 0, -2);
    this.addRoad(10, 10, 10, 0, -5);
    this.addRoad(10, 10, 10, 0, 8);
    this.addRoad(10, 10, 10, 0, 5);
    this.addRoad(10, 10, 10, 0, -7);
    this.addRoad(10, 10, 10, 0, 5);
    this.addRoad(10, 10, 10, 0, -2);
  }

  private addDownhillToEnd(num: number = 200) {
    this.addRoad(num, num, num, -2, -this.lastY() / this.segmentLength);  // -EASY curve
  }

  private resetSprites() {
    // Add billboards at specific positions
    this.addSprite(20, SPRITES.BILLBOARD07, -1);
    this.addSprite(40, SPRITES.BILLBOARD06, -1);
    this.addSprite(60, SPRITES.BILLBOARD08, -1);
    this.addSprite(80, SPRITES.BILLBOARD09, -1);
    this.addSprite(100, SPRITES.BILLBOARD01, -1);
    this.addSprite(120, SPRITES.BILLBOARD02, -1);
    this.addSprite(140, SPRITES.BILLBOARD03, -1);
    this.addSprite(160, SPRITES.BILLBOARD04, -1);
    this.addSprite(180, SPRITES.BILLBOARD05, -1);

    this.addSprite(240, SPRITES.BILLBOARD07, -1.2);
    this.addSprite(240, SPRITES.BILLBOARD06, 1.2);
    this.addSprite(this.segments.length - 25, SPRITES.BILLBOARD07, -1.2);
    this.addSprite(this.segments.length - 25, SPRITES.BILLBOARD06, 1.2);

    // Add palm trees
    for (let n = 10; n < 200; n += 4 + Math.floor(n / 100)) {
      this.addSprite(n, SPRITES.PALM_TREE, 0.5 + Math.random() * 0.5);
      this.addSprite(n, SPRITES.PALM_TREE, 1 + Math.random() * 2);
    }

    // Add columns and trees
    for (let n = 250; n < 1000; n += 5) {
      this.addSprite(n, SPRITES.COLUMN, 1.1);
      this.addSprite(n + Util.randomInt(0, 5), SPRITES.TREE1, -1 - (Math.random() * 2));
      this.addSprite(n + Util.randomInt(0, 5), SPRITES.TREE2, -1 - (Math.random() * 2));
    }

    // Add random plants
    for (let n = 200; n < this.segments.length; n += 3) {
      this.addSprite(n, Util.randomChoice((SPRITES as any).PLANTS), Util.randomChoice([1, -1]) * (2 + Math.random() * 5));
    }

    // Add billboard clusters
    for (let n = 1000; n < (this.segments.length - 50); n += 100) {
      const side = Util.randomChoice([1, -1]);
      this.addSprite(n + Util.randomInt(0, 50), Util.randomChoice((SPRITES as any).BILLBOARDS), -side);
      for (let i = 0; i < 20; i++) {
        const sprite = Util.randomChoice((SPRITES as any).PLANTS);
        const offset = side * (1.5 + Math.random());
        this.addSprite(n + Util.randomInt(0, 50), sprite, offset);
      }
    }

    // Add road obstacles
    this.addRoadObstacles();
  }

  private addRoadObstacles() {
    // Only add obstacles if score is >= 10000
    if (this.score >= 10000) {
      // Add STUMP obstacles on the road
      for (let n = 100; n < this.segments.length - 100; n += Util.randomInt(40, 100)) {
        // Random chance to add an obstacle
        if (Math.random() < 0.4) { // 40% chance
          const lanePositions = [-0.5, 0, 0.5]; // Left, Center, Right lanes
          const laneOffset = Util.randomChoice(lanePositions);
          this.addSprite(n, SPRITES.STUMP, laneOffset);
        }
      }
    }
  }

  private addSprite(n: number, sprite: any, offset: number) {
    if (this.segments[n]) {
      this.segments[n].sprites.push({ source: sprite, offset: offset });
    }
  }

  private resetCars() {
    this.cars = [];
    for (let n = 0; n < this.totalCars; n++) {
      // Dynamic car positioning based on lanes
      const maxOffset = this.lanes === 4 ? 1.2 : 0.8;
      const offset = Math.random() * Util.randomChoice([-maxOffset, maxOffset]);
      const z = Math.floor(Math.random() * this.segments.length) * this.segmentLength;
      const sprite = Util.randomChoice((SPRITES as any).CARS);
      const speed = this.maxSpeed / 4 + Math.random() * this.maxSpeed / (sprite === SPRITES.SEMI ? 4 : 2);
      const car = { offset: offset, z: z, sprite: sprite, speed: speed, percent: 0 };
      const segment = this.findSegment(car.z);
      if (segment) {
        segment.cars.push(car);
        this.cars.push(car);
      }
    }
  }

  private findSegment(z: number): any {
    return this.segments[Math.floor(z / this.segmentLength) % this.segments.length];
  }

  private updateCars(dt: number, playerSegment: any, playerW: number) {
    for (let n = 0; n < this.cars.length; n++) {
      const car = this.cars[n];
      const oldSegment = this.findSegment(car.z);
      car.offset = car.offset + this.updateCarOffset(car, oldSegment, playerSegment, playerW);
      car.z = Util.increase(car.z, dt * car.speed, this.trackLength);
      car.percent = Util.percentRemaining(car.z, this.segmentLength);
      const newSegment = this.findSegment(car.z);
      if (oldSegment !== newSegment) {
        const index = oldSegment.cars.indexOf(car);
        oldSegment.cars.splice(index, 1);
        newSegment.cars.push(car);
      }
    }
  }

  private handleObstacleCollision() {
    this.lives--;
    this.speed = this.maxSpeed / 5; // Slow down like hitting a wall
    
    // Track obstacle hit event
    this.eventTracker.trackObstacleHit(this.score, this.lives, this.speed);
    
    if (this.lives <= 0) {
      this.isGameOver = true;
      this.speed = 0;
      // Track game over
      this.eventTracker.trackGameOver(this.score, this.currentLapTime);
    }
  }

  private updateCarOffset(car: any, carSegment: any, playerSegment: any, playerW: number): number {
    const lookahead = 20;
    const carW = car.sprite.w * (SPRITES as any).SCALE;

    // Optimization: don't bother steering around other cars when 'out of sight' of the player
    if ((carSegment.index - playerSegment.index) > this.drawDistance) {
      return 0;
    }

    for (let i = 1; i < lookahead; i++) {
      const segment = this.segments[(carSegment.index + i) % this.segments.length];

      if ((segment === playerSegment) && (car.speed > this.speed) && (Util.overlap(this.playerX, playerW, car.offset, carW, 1.2))) {
        let dir;
        if (this.playerX > 0.5) {
          dir = -1;
        } else if (this.playerX < -0.5) {
          dir = 1;
        } else {
          dir = (car.offset > this.playerX) ? 1 : -1;
        }
        return dir * 1/i * (car.speed - this.speed) / this.maxSpeed;
      }

      for (let j = 0; j < segment.cars.length; j++) {
        const otherCar = segment.cars[j];
        const otherCarW = otherCar.sprite.w * (SPRITES as any).SCALE;
        if ((car.speed > otherCar.speed) && Util.overlap(car.offset, carW, otherCar.offset, otherCarW, 1.2)) {
          let dir;
          if (otherCar.offset > 0.5) {
            dir = -1;
          } else if (otherCar.offset < -0.5) {
            dir = 1;
          } else {
            dir = (car.offset > otherCar.offset) ? 1 : -1;
          }
          return dir * 1/i * (car.speed - otherCar.speed) / this.maxSpeed;
        }
      }
    }

    // If no cars ahead, but I have somehow ended up off road, then steer back on
    if (car.offset < -0.9) {
      return 0.1;
    } else if (car.offset > 0.9) {
      return -0.1;
    } else {
      return 0;
    }
  }

  start() {
    this.lastTime = Util.timestamp();
    this.gameLoop();
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = 0;
    }
  }

  private gameLoop() {
    const now = Util.timestamp();
    const dt = Math.min(1, (now - this.lastTime) / 1000);
    
    this.update(dt);
    this.render();
    
    // FPS calculation
    this.fpsCounter++;
    this.fpsTime += dt;
    if (this.fpsTime >= 1) {
      const fps = Math.round(this.fpsCounter / this.fpsTime);
      this.onFpsUpdate?.(fps);
      this.fpsCounter = 0;
      this.fpsTime = 0;
    }
    
    this.lastTime = now;
    this.animationId = requestAnimationFrame(() => this.gameLoop());
  }

  private update(dt: number) {
    // Only update game logic if not game over
    if (!this.isGameOver) {
    
    const playerSegment = this.findSegment(this.position + this.playerZ);
    const playerW = SPRITES.PLAYER_STRAIGHT.w * (SPRITES as any).SCALE;
    const speedPercent = this.speed / this.maxSpeed;
    const dx = dt * 2 * speedPercent;
    const startPosition = this.position;
    
    
    // Update cars first
    this.updateCars(dt, playerSegment, playerW);
    
    this.position = Util.increase(this.position, dt * this.speed, this.trackLength);
    
      // Score system - gain points for distance traveled (slower scoring)
      const distanceTraveled = Math.floor(this.position / 500); // Changed from 100 to 500
      if (distanceTraveled > this.lastScorePosition) {
        this.score += (distanceTraveled - this.lastScorePosition) * 5; // Changed from 10 to 5
        this.lastScorePosition = distanceTraveled;
        
        // Reduce lanes from 4 to 3 after reaching 2500 score
        if (this.score >= 2500 && !this.lanesReduced && this.lanes > 3) {
          this.lanes = 3;
          this.lanesReduced = true;
          console.log('🛣️ Lanes reduced to 3 at 2500 score!');
        }
        
        // Track distance for validation (less frequent)
        this.eventTracker.trackDistance(this.position, this.score);
      }
    
    // Dynamic obstacle spawning after 10000 score
    this.updateDynamicObstacles();
    
    if (this.keyLeft) {
      this.playerX = this.playerX - dx;
    } else if (this.keyRight) {
      this.playerX = this.playerX + dx;
    }
    
    
    this.playerX = this.playerX - (dx * speedPercent * playerSegment.curve * 0.3);
    
    if (this.keyFaster) {
      this.speed = Util.accelerate(this.speed, this.accel, dt);
    } else if (this.keySlower) {
      this.speed = Util.accelerate(this.speed, this.breaking, dt);
    } else {
      this.speed = Util.accelerate(this.speed, this.decel, dt);
    }
    
    // Obstacle collision detection (check all sprites on road)
    for (let n = 0; n < playerSegment.sprites.length; n++) {
      const sprite = playerSegment.sprites[n];
      const spriteW = sprite.source.w * (SPRITES as any).SCALE;
      
      // Check if it's an obstacle (STUMP) and if player overlaps with it
      if ((SPRITES as any).OBSTACLES.includes(sprite.source)) {
        if (Util.overlap(this.playerX, playerW, sprite.offset, spriteW, 0.3)) { // Reduced from 0.5 to 0.3 for tighter collision
          this.handleObstacleCollision();
          break;
        }
      }
    }

    // Off-road detection - dynamic based on lanes
    const laneBoundary = this.lanes === 4 ? 1.5 : 1;
    if ((this.playerX < -laneBoundary) || (this.playerX > laneBoundary)) {
      if (this.speed > this.offRoadLimit) {
        this.speed = Util.accelerate(this.speed, this.offRoadDecel, dt);
      }

      // Roadside sprite collision detection (trees, etc.)
      for (let n = 0; n < playerSegment.sprites.length; n++) {
        const sprite = playerSegment.sprites[n];
        const spriteW = sprite.source.w * (SPRITES as any).SCALE;
        if (!((SPRITES as any).OBSTACLES.includes(sprite.source))) { // Not an obstacle
          if (Util.overlap(this.playerX, playerW, sprite.offset + spriteW/2 * (sprite.offset > 0 ? 1 : -1), spriteW)) {
            this.speed = this.maxSpeed / 5;
            this.position = Util.increase(playerSegment.p1.world.z, -this.playerZ, this.trackLength);
            break;
          }
        }
      }
    }

    // Car collision detection (with immunity system)
    const currentTime = Date.now();
    const isImmune = (currentTime - this.lastCarCollision) < this.collisionImmunityDuration;
    
    if (!isImmune) {
      for (let n = 0; n < playerSegment.cars.length; n++) {
        const car = playerSegment.cars[n];
        const carW = car.sprite.w * (SPRITES as any).SCALE;
        if (Util.overlap(this.playerX, playerW, car.offset, carW, 0.8)) {
          // Record collision time for immunity
          this.lastCarCollision = currentTime;
          
          // Check if high-speed collision (player going much faster than 120 mph equivalent)
          const highSpeedThreshold = this.maxSpeed * 0.6; // About 120 mph equivalent
          if (this.speed > highSpeedThreshold && this.speed > car.speed * 1.5) {
            // High speed collision - lose a life
            this.eventTracker.trackCarCrash(this.score, this.lives - 1, this.speed);
            this.handleObstacleCollision();
          } else {
            // Normal collision - just slow down
            this.speed = car.speed * (car.speed / this.speed);
            this.position = Util.increase(car.z, -this.playerZ, this.trackLength);
          }
          break;
        }
      }
    }
    
    // Dynamic player limits based on lanes
    const maxPlayerX = this.lanes === 4 ? 4 : 3;
    this.playerX = Util.limit(this.playerX, -maxPlayerX, maxPlayerX);
    this.speed = Util.limit(this.speed, 0, this.maxSpeed);
    
    this.skyOffset = Util.increase(this.skyOffset, 0.001 * playerSegment.curve * (this.position - startPosition) / this.segmentLength, 1);
    this.hillOffset = Util.increase(this.hillOffset, 0.002 * playerSegment.curve * (this.position - startPosition) / this.segmentLength, 1);
    this.treeOffset = Util.increase(this.treeOffset, 0.003 * playerSegment.curve * (this.position - startPosition) / this.segmentLength, 1);
    
    // Lap timing logic
    if (this.position > this.playerZ) {
      if (this.currentLapTime && (startPosition < this.playerZ)) {
        this.lastLapTime = this.currentLapTime;
        this.currentLapTime = 0;
        if (this.lastLapTime <= this.fastLapTime || this.fastLapTime === 0) {
          this.fastLapTime = this.lastLapTime;
        }
      } else {
        this.currentLapTime += dt;
      }
    }
    }
    
    // Always update stats, even when game is over
    this.onStatsUpdate?.({
      speed: 5 * Math.round(this.speed / 500),
      currentLapTime: this.currentLapTime,
      lastLapTime: this.lastLapTime,
      fastLapTime: this.fastLapTime || 180,
      score: this.score,
      lives: this.lives,
      isGameOver: this.isGameOver
    });
  }

  private render() {
    if (!this.background || !this.sprites) return;
    
    const baseSegment = this.findSegment(this.position);
    const basePercent = Util.percentRemaining(this.position, this.segmentLength);
    const playerSegment = this.findSegment(this.position + this.playerZ);
    const playerPercent = Util.percentRemaining(this.position + this.playerZ, this.segmentLength);
    const playerY = Util.interpolate(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
    let maxy = this.height;
    
    let x = 0;
    let dx = -(baseSegment.curve * basePercent);
    
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    // Render background layers
    Render.background(this.ctx, this.background, this.width, this.height, BACKGROUND.SKY, this.skyOffset, this.resolution * 0.001 * playerY);
    Render.background(this.ctx, this.background, this.width, this.height, BACKGROUND.HILLS, this.hillOffset, this.resolution * 0.002 * playerY);
    Render.background(this.ctx, this.background, this.width, this.height, BACKGROUND.TREES, this.treeOffset, this.resolution * 0.003 * playerY);
    
    // Render road segments
    for (let n = 0; n < this.drawDistance; n++) {
      const segment = this.segments[(baseSegment.index + n) % this.segments.length];
      segment.looped = segment.index < baseSegment.index;
      segment.fog = Util.exponentialFog(n / this.drawDistance, this.fogDensity);
      segment.clip = maxy;
      
      Util.project(segment.p1, (this.playerX * this.roadWidth) - x, playerY + this.cameraHeight, this.position - (segment.looped ? this.trackLength : 0), this.cameraDepth, this.width, this.height, this.roadWidth);
      Util.project(segment.p2, (this.playerX * this.roadWidth) - x - dx, playerY + this.cameraHeight, this.position - (segment.looped ? this.trackLength : 0), this.cameraDepth, this.width, this.height, this.roadWidth);
      
      x = x + dx;
      dx = dx + segment.curve;
      
      if ((segment.p1.camera.z <= this.cameraDepth) ||
          (segment.p2.screen.y >= segment.p1.screen.y) ||
          (segment.p2.screen.y >= maxy)) {
        continue;
      }
      
      Render.segment(this.ctx, this.width, this.lanes,
        segment.p1.screen.x, segment.p1.screen.y, segment.p1.screen.w,
        segment.p2.screen.x, segment.p2.screen.y, segment.p2.screen.w,
        segment.fog, segment.color);
      
      maxy = segment.p1.screen.y;
    }
    
    // Render sprites and cars
    for (let n = (this.drawDistance - 1); n > 0; n--) {
      const segment = this.segments[(baseSegment.index + n) % this.segments.length];
      
      // Render cars
      for (let i = 0; i < segment.cars.length; i++) {
        const car = segment.cars[i];
        const spriteScale = Util.interpolate(segment.p1.screen.scale, segment.p2.screen.scale, car.percent);
        const spriteX = Util.interpolate(segment.p1.screen.x, segment.p2.screen.x, car.percent) + (spriteScale * car.offset * this.roadWidth * this.width / 2);
        const spriteY = Util.interpolate(segment.p1.screen.y, segment.p2.screen.y, car.percent);
        Render.sprite(this.ctx, this.width, this.height, this.resolution, this.roadWidth, this.sprites, car.sprite, spriteScale, spriteX, spriteY, -0.5, -1, segment.clip);
      }
      
      // Render sprites
      for (let i = 0; i < segment.sprites.length; i++) {
        const sprite = segment.sprites[i];
        const spriteScale = segment.p1.screen.scale;
        const spriteX = segment.p1.screen.x + (spriteScale * sprite.offset * this.roadWidth * this.width / 2);
        const spriteY = segment.p1.screen.y;
        Render.sprite(this.ctx, this.width, this.height, this.resolution, this.roadWidth, this.sprites, sprite.source, spriteScale, spriteX, spriteY, (sprite.offset < 0 ? -1 : 0), -1, segment.clip);
      }
      
      // Render player
      if (segment === playerSegment) {
        Render.player(this.ctx, this.width, this.height, this.resolution, this.roadWidth, this.sprites, this.speed / this.maxSpeed,
          this.cameraDepth / this.playerZ,
          this.width / 2,
          (this.height / 2) - (this.cameraDepth / this.playerZ * Util.interpolate(playerSegment.p1.camera.y, playerSegment.p2.camera.y, playerPercent) * this.height / 2),
          this.speed * (this.keyLeft ? -1 : this.keyRight ? 1 : 0),
          playerSegment.p2.world.y - playerSegment.p1.world.y);
      }
    }
  }

  updateSettings(settings: GameSettings) {
    const resolutionMap: { [key: string]: { width: number; height: number } } = {
      fine: { width: 1280, height: 960 },
      high: { width: 1024, height: 768 },
      medium: { width: 640, height: 480 },
      low: { width: 480, height: 360 }
    };
    
    if (settings.resolution && resolutionMap[settings.resolution]) {
      const res = resolutionMap[settings.resolution];
      settings.width = res.width;
      settings.height = res.height;
    }
    
    this.reset(settings);
  }

  async restartGame() {
    // Stop current game loop
    this.stop();
    
    // Reset all game variables
    this.score = 0;
    this.lives = 3;
    this.isGameOver = false;
    this.lastScorePosition = 0;
    this.lanesReduced = false; // Reset lanes reduction flag
    this.lanes = 4; // Reset to 4 lanes
    this.position = 0;
    this.speed = 0;
    this.playerX = 0;
    this.currentLapTime = 0;
    this.lastLapTime = 0;
    this.fastLapTime = 0;
    
    // Reset visual offsets
    this.skyOffset = 0;
    this.hillOffset = 0;
    this.treeOffset = 0;
    
    // Reset input states
    this.keyLeft = false;
    this.keyRight = false;
    this.keyFaster = false;
    this.keySlower = false;
    
    // Reset obstacle spawning
    this.lastObstacleSpawn = 0;
    
    // Reset collision immunity
    this.lastCarCollision = 0;
    
    // Reset event tracking with new server session
    const sessionObtained = await this.eventTracker.reset();
    if (!sessionObtained) {
      console.error('Failed to obtain new session for restart');
      return false;
    }
    
    // Reset road and cars
    this.resetRoad();
    
    // Restart game loop
    this.start();
    
    return true;
  }

  private lastObstacleSpawn = 0;
  private lastCarCollision = 0;
  private collisionImmunityDuration = 5000; // 5 seconds in milliseconds
  
  private updateDynamicObstacles() {
    // Only spawn obstacles if score >= 5000
    if (this.score < 5000) {
      return;
    }
    
    // Spawn obstacles ahead of player
    const currentSegmentIndex = this.findSegmentIndex(this.position + this.playerZ);
    const spawnDistance = 200; // Segments ahead to spawn obstacles
    const spawnSegmentIndex = currentSegmentIndex + spawnDistance;
    
    // Only spawn if we haven't spawned recently at this position
    if (spawnSegmentIndex > this.lastObstacleSpawn + 50 && spawnSegmentIndex < this.segments.length - 100) {
      // Random chance to spawn an obstacle
      if (Math.random() < 0.3) { // 30% chance
        const lanePositions = [-0.5, 0, 0.5]; // Left, Center, Right lanes
        const laneOffset = Util.randomChoice(lanePositions);
        this.addSprite(spawnSegmentIndex, SPRITES.STUMP, laneOffset);
        this.lastObstacleSpawn = spawnSegmentIndex;
      }
    }
  }
  
  private findSegmentIndex(z: number): number {
    return Math.floor(z / this.segmentLength) % this.segments.length;
  }
}
