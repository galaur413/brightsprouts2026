import { useEffect, useRef, useState, useCallback } from 'react';
import { AppState } from 'react-native';
import { PhysicsEngine } from '../engine/PhysicsEngine';
import { CollisionHandler } from '../engine/CollisionHandler';
import type { BallConfig, BallPosition } from '../engine/types';

interface UsePhysicsEngineParams {
  containerSize: { width: number; height: number };
  balls: BallConfig[];
}

interface UsePhysicsEngineResult {
  ballPositions: BallPosition[];
  applyForce: (bodyId: string, force: { x: number; y: number }) => void;
  isReady: boolean;
}

export function usePhysicsEngine({
  containerSize,
  balls,
}: UsePhysicsEngineParams): UsePhysicsEngineResult {
  const [ballPositions, setBallPositions] = useState<BallPosition[]>([]);
  const [isReady, setIsReady] = useState(false);

  const engineRef = useRef<PhysicsEngine | null>(null);
  const collisionHandlerRef = useRef<CollisionHandler | null>(null);
  const rafRef = useRef<number>(0);
  const appStateRef = useRef(AppState.currentState);
  const isRunningRef = useRef(false);

  // Initialize engine when container size is known
  useEffect(() => {
    if (containerSize.width === 0 || containerSize.height === 0) {
      return;
    }

    const engine = new PhysicsEngine();
    engine.init(containerSize);

    // Add balls
    balls.forEach((ball) => {
      engine.addBall(ball);
    });

    // Set up collision handler
    const collisionHandler = new CollisionHandler(engine.getEngine());
    collisionHandler.listen();

    engineRef.current = engine;
    collisionHandlerRef.current = collisionHandler;

    // Start the engine
    engine.start();
    isRunningRef.current = true;
    setIsReady(true);

    // Animation loop
    const update = (): void => {
      if (engineRef.current && isRunningRef.current) {
        const positions = engineRef.current.getBallPositions();
        setBallPositions(positions);
      }
      rafRef.current = requestAnimationFrame(update);
    };
    rafRef.current = requestAnimationFrame(update);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      collisionHandler.unlisten();
      engine.clear();
      engineRef.current = null;
      collisionHandlerRef.current = null;
      isRunningRef.current = false;
      setIsReady(false);
    };
    // We intentionally only reinitialize when containerSize changes,
    // not when balls array reference changes, to avoid constant re-creation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerSize.width, containerSize.height]);

  // Incrementally add/remove balls when the balls array changes
  // (e.g. user creates a new game — only the new ball drops from top)
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !isReady) return;

    const currentIds = new Set(balls.map((b) => b.id));

    // Add new balls that don't exist in the engine yet
    balls.forEach((ball) => {
      if (!engine.hasBall(ball.id)) {
        engine.addBall(ball);
      }
    });

    // Remove balls that no longer exist in the config
    const enginePositions = engine.getBallPositions();
    enginePositions.forEach((pos) => {
      if (!currentIds.has(pos.id)) {
        engine.removeBall(pos.id);
      }
    });
  }, [balls, isReady]);

  // Handle app state changes
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (
        appStateRef.current.match(/active/) &&
        nextState.match(/inactive|background/)
      ) {
        engineRef.current?.stop();
        isRunningRef.current = false;
      } else if (
        appStateRef.current.match(/inactive|background/) &&
        nextState === 'active'
      ) {
        engineRef.current?.start();
        isRunningRef.current = true;
      }
      appStateRef.current = nextState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const applyForce = useCallback(
    (bodyId: string, force: { x: number; y: number }) => {
      engineRef.current?.applyForce(bodyId, force);
    },
    [],
  );

  return { ballPositions, applyForce, isReady };
}
