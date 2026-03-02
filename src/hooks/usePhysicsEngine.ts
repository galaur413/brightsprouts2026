import { useEffect, useRef, useState, useCallback } from 'react';
import { AppState } from 'react-native';
import { PhysicsEngine } from '../engine/PhysicsEngine';
import { CollisionHandler } from '../engine/CollisionHandler';
import type { BallConfig, BallPosition } from '../engine/types';

interface UsePhysicsEngineParams {
  containerSize: { width: number; height: number };
  balls: BallConfig[];
  isFocused: boolean;
}

interface UsePhysicsEngineResult {
  ballPositions: BallPosition[];
  applyForce: (bodyId: string, force: { x: number; y: number }) => void;
  isReady: boolean;
}

export function usePhysicsEngine({
  containerSize,
  balls,
  isFocused,
}: UsePhysicsEngineParams): UsePhysicsEngineResult {
  const [ballPositions, setBallPositions] = useState<BallPosition[]>([]);
  const [isReady, setIsReady] = useState(false);

  const engineRef = useRef<PhysicsEngine | null>(null);
  const collisionHandlerRef = useRef<CollisionHandler | null>(null);
  const rafRef = useRef<number>(0);
  const appStateRef = useRef(AppState.currentState);
  const isRunningRef = useRef(false);
  const isFocusedRef = useRef(isFocused);
  isFocusedRef.current = isFocused;
  // Track whether we've been unfocused at least once, so wakeAll
  // only fires on RE-focus, not on the initial mount.
  const hasBlurredRef = useRef(false);

  // Initialize engine when container size is known
  useEffect(() => {
    if (containerSize.width === 0 || containerSize.height === 0) {
      return;
    }

    const engine = new PhysicsEngine();
    engine.init(containerSize);

    // Add all balls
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

    // Animation loop — always schedules next frame; skips reads when paused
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

  // Pause/resume when screen focus changes
  useEffect(() => {
    if (!engineRef.current) return;
    if (isFocused) {
      engineRef.current.start();
      isRunningRef.current = true;
      // Only wake balls when returning from another screen, not on first mount
      if (hasBlurredRef.current) {
        engineRef.current.wakeAll();
      }
    } else {
      hasBlurredRef.current = true;
      engineRef.current.stop();
      isRunningRef.current = false;
    }
  }, [isFocused]);

  // Sync balls when the array changes (e.g. user creates a new game)
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.syncBalls(balls);
  }, [balls]);

  // Handle app state changes (only resume if screen is also focused)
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
        nextState === 'active' &&
        isFocusedRef.current
      ) {
        engineRef.current?.start();
        isRunningRef.current = true;
        engineRef.current?.wakeAll();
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
