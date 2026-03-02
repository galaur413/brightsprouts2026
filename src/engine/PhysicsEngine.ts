import Matter from 'matter-js';
import type { BallConfig, BallPosition, PhysicsConfig, WallBounds } from './types';
import { DEFAULT_PHYSICS_CONFIG } from './types';

/** Thick enough that no ball can tunnel through in a single frame */
const WALL_THICKNESS = 500;
/** Inset from screen edges so balls don't rest where users might swipe off-app */
const EDGE_PADDING = 30;

export class PhysicsEngine {
  private engine: Matter.Engine;
  private runner: Matter.Runner;
  private balls: Map<string, Matter.Body> = new Map();
  private config: PhysicsConfig;
  private bounds: WallBounds | null = null;

  constructor(config: PhysicsConfig = DEFAULT_PHYSICS_CONFIG) {
    this.config = config;
    this.engine = Matter.Engine.create({
      enableSleeping: true,
    });
    this.engine.gravity.y = this.config.gravity;
    this.runner = Matter.Runner.create();
  }

  init(bounds: WallBounds): void {
    this.bounds = bounds;
    const { width, height } = bounds;

    // Inset play area so balls stay away from screen edges
    const left = EDGE_PADDING;
    const right = width - EDGE_PADDING;
    const top = EDGE_PADDING;
    const bottom = height - EDGE_PADDING;
    const playWidth = right - left;
    const playHeight = bottom - top;

    // Floor
    const floor = Matter.Bodies.rectangle(
      width / 2,
      bottom + WALL_THICKNESS / 2,
      playWidth + WALL_THICKNESS * 2,
      WALL_THICKNESS,
      { isStatic: true, label: 'wall-floor' },
    );

    // Left wall
    const leftWall = Matter.Bodies.rectangle(
      left - WALL_THICKNESS / 2,
      height / 2,
      WALL_THICKNESS,
      playHeight + WALL_THICKNESS * 2,
      { isStatic: true, label: 'wall-left' },
    );

    // Right wall
    const rightWall = Matter.Bodies.rectangle(
      right + WALL_THICKNESS / 2,
      height / 2,
      WALL_THICKNESS,
      playHeight + WALL_THICKNESS * 2,
      { isStatic: true, label: 'wall-right' },
    );

    // Top wall (ceiling)
    const topWall = Matter.Bodies.rectangle(
      width / 2,
      top - WALL_THICKNESS / 2,
      playWidth + WALL_THICKNESS * 2,
      WALL_THICKNESS,
      { isStatic: true, label: 'wall-top' },
    );

    Matter.World.add(this.engine.world, [floor, leftWall, rightWall, topWall]);
  }

  addBall(config: BallConfig): Matter.Body {
    if (this.balls.size >= this.config.maxBalls) {
      throw new Error(`Maximum ball count (${this.config.maxBalls}) reached`);
    }

    const width = this.bounds?.width ?? 300;
    const margin = config.radius + 10;
    const x = margin + Math.random() * (width - margin * 2);
    const y = config.radius + 20;

    const body = Matter.Bodies.circle(x, y, config.radius, {
      restitution: this.config.restitution,
      friction: this.config.friction,
      frictionAir: this.config.frictionAir,
      label: config.id,
    });

    Matter.World.add(this.engine.world, body);
    this.balls.set(config.id, body);
    return body;
  }

  removeBall(id: string): void {
    const body = this.balls.get(id);
    if (body) {
      Matter.World.remove(this.engine.world, body);
      this.balls.delete(id);
    }
  }

  /** Wake every ball and apply a tiny nudge so gravity re-engages. */
  wakeAll(): void {
    this.balls.forEach((body) => {
      Matter.Sleeping.set(body, false);
      Matter.Body.applyForce(body, body.position, {
        x: (Math.random() - 0.5) * 0.02,
        y: -0.03,
      });
    });
  }

  /** Diff current balls against desired configs — add/remove without full reinit. */
  syncBalls(configs: BallConfig[]): void {
    const desiredIds = new Set(configs.map((c) => c.id));

    // Remove balls no longer in configs
    for (const id of this.balls.keys()) {
      if (!desiredIds.has(id)) {
        this.removeBall(id);
      }
    }

    // Add balls that are new
    for (const config of configs) {
      if (!this.balls.has(config.id)) {
        this.addBall(config);
      }
    }
  }

  applyForce(bodyId: string, force: { x: number; y: number }): void {
    const body = this.balls.get(bodyId);
    if (body) {
      // Wake the body if it is sleeping
      Matter.Sleeping.set(body, false);
      Matter.Body.applyForce(body, body.position, force);
    }
  }

  getBallPositions(): BallPosition[] {
    if (!this.bounds) return [];

    const positions: BallPosition[] = [];
    const maxSpeed = 40;
    const minX = EDGE_PADDING;
    const maxX = this.bounds.width - EDGE_PADDING;
    const minY = EDGE_PADDING;
    const maxY = this.bounds.height - EDGE_PADDING;

    this.balls.forEach((body, id) => {
      // Clamp velocity
      const speed = Math.sqrt(
        body.velocity.x * body.velocity.x + body.velocity.y * body.velocity.y,
      );
      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        Matter.Body.setVelocity(body, {
          x: body.velocity.x * scale,
          y: body.velocity.y * scale,
        });
      }

      // Hard clamp: if a ball escapes bounds, force it back inside
      const { x, y } = body.position;
      if (x < minX || x > maxX || y < minY || y > maxY) {
        Matter.Body.setPosition(body, {
          x: Math.max(minX, Math.min(maxX, x)),
          y: Math.max(minY, Math.min(maxY, y)),
        });
        Matter.Body.setVelocity(body, { x: 0, y: 0 });
      }

      positions.push({
        id,
        x: body.position.x,
        y: body.position.y,
        angle: body.angle,
      });
    });
    return positions;
  }

  getEngine(): Matter.Engine {
    return this.engine;
  }

  start(): void {
    Matter.Runner.run(this.runner, this.engine);
  }

  stop(): void {
    Matter.Runner.stop(this.runner);
  }

  clear(): void {
    this.stop();
    this.balls.clear();
    Matter.World.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
  }
}
