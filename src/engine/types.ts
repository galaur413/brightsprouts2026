export interface BallConfig {
  id: string;
  label: string;
  radius: number;
  color: string;
  imageUrl?: string;
  iconImage?: number;
  gameId: string;
  packType: 'bundled' | 'custom';
  isPremium: boolean;
  isCreateBall?: boolean;
  iconScale?: number;
}

export interface PhysicsConfig {
  gravity: number;
  restitution: number;
  friction: number;
  frictionAir: number;
  maxBalls: number;
}

export interface WallBounds {
  width: number;
  height: number;
}

export interface BallPosition {
  id: string;
  x: number;
  y: number;
  angle: number;
}

export const DEFAULT_PHYSICS_CONFIG: PhysicsConfig = {
  gravity: 0.8,
  restitution: 0.7,
  friction: 0.1,
  frictionAir: 0.01,
  maxBalls: 20,
};
