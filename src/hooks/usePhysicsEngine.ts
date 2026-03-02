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

  // --- rAF loop helpers ---
  const tick = useCallback(() => {
    if (!isRunningRef.current) return;
    if (engineRef.current) {
      const positions = engineRef.current.getBallPositions();
      setBallPositions(positions);
    }
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startLoop = useCallback(() => {
    if (isRunningRef.current) return; // already running
    isRunningRef.current = true;
    engineRef.current?.start();
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const stopLoop = useCallback(() => {
    isRunningRef.current = false;
    engineRef.current?.stop();
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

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
    setIsReady(true);

    // Only start if screen is focused
    if (isFocusedRef.current) {
      startLoop();
    }

    return () => {
      stopLoop();
      collisionHandler.unlisten();
      engine.clear();
      engineRef.current = null;
      collisionHandlerRef.current = null;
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
      startLoop();
      engineRef.current.wakeAll();
    } else {
      stopLoop();
    }
  }, [isFocused, startLoop, stopLoop]);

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
        stopLoop();
      } else if (
        appStateRef.current.match(/inactive|background/) &&
        nextState === 'active' &&
        isFocusedRef.current
      ) {
        startLoop();
        engineRef.current?.wakeAll();
      }
      appStateRef.current = nextState;
    });

    return () => {
      subscription.remove();
    };
  }, [startLoop, stopLoop]);

  const applyForce = useCallback(
    (bodyId: string, force: { x: number; y: number }) => {
      engineRef.current?.applyForce(bodyId, force);
    },
    [],
  );

  return { ballPositions, applyForce, isReady };
}
