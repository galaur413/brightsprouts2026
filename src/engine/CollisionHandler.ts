import Matter from 'matter-js';
import * as Haptics from 'expo-haptics';

export type CollisionCallback = (
  bodyALabel: string,
  bodyBLabel: string,
) => void;

export class CollisionHandler {
  private engine: Matter.Engine;
  private onBallWall?: CollisionCallback;
  private onBallBall?: CollisionCallback;

  constructor(engine: Matter.Engine) {
    this.engine = engine;
  }

  listen(callbacks?: {
    onBallWall?: CollisionCallback;
    onBallBall?: CollisionCallback;
  }): void {
    this.onBallWall = callbacks?.onBallWall;
    this.onBallBall = callbacks?.onBallBall;

    Matter.Events.on(this.engine, 'collisionStart', this.handleCollision);
  }

  unlisten(): void {
    Matter.Events.off(this.engine, 'collisionStart', this.handleCollision);
  }

  private handleCollision = (
    event: Matter.IEventCollision<Matter.Engine>,
  ): void => {
    const pairs = event.pairs;

    for (const pair of pairs) {
      const labelA = pair.bodyA.label ?? '';
      const labelB = pair.bodyB.label ?? '';
      const isWallA = labelA.startsWith('wall-');
      const isWallB = labelB.startsWith('wall-');

      // Calculate collision intensity from relative velocity
      const relativeVelocity = Math.sqrt(
        Math.pow(
          pair.bodyA.velocity.x - pair.bodyB.velocity.x,
          2,
        ) +
          Math.pow(
            pair.bodyA.velocity.y - pair.bodyB.velocity.y,
            2,
          ),
      );

      const isSignificant = relativeVelocity > 2;

      if (isWallA || isWallB) {
        // Ball-wall collision
        if (isSignificant) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
            () => {
              // Haptic feedback not available, ignore
            },
          );
        }
        this.onBallWall?.(labelA, labelB);
      } else {
        // Ball-ball collision
        if (isSignificant) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
            () => {
              // Haptic feedback not available, ignore
            },
          );
        }
        this.onBallBall?.(labelA, labelB);
      }
    }
  };
}
