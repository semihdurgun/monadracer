'use client';

import React, { useEffect, useRef, useState } from 'react';

interface StatsProps {
  parentId?: string;
  id?: string;
}

interface StatsData {
  fps: number;
  ms: number;
  fpsMin: number;
  fpsMax: number;
  msMin: number;
  msMax: number;
}

export function GameStats({ parentId = 'stats-container', id = 'stats' }: StatsProps) {
  const [stats, setStats] = useState<StatsData>({
    fps: 0,
    ms: 0,
    fpsMin: 1000,
    fpsMax: 0,
    msMin: 1000,
    msMax: 0
  });
  
  const [mode, setMode] = useState(0); // 0 = FPS, 1 = MS
  const [performance, setPerformance] = useState<'good' | 'ok' | 'bad'>('ok');
  const startTimeRef = useRef<number>(Date.now());
  const prevTimeRef = useRef<number>(Date.now());
  const framesRef = useRef<number>(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const updateStats = () => {
      const now = Date.now();
      const ms = now - startTimeRef.current;
      framesRef.current++;

      if (now > prevTimeRef.current + 1000) {
        const fps = Math.round((framesRef.current * 1000) / (now - prevTimeRef.current));
        
        setStats(prev => {
          const newStats = {
            fps,
            ms,
            fpsMin: Math.min(prev.fpsMin, fps),
            fpsMax: Math.max(prev.fpsMax, fps),
            msMin: Math.min(prev.msMin, ms),
            msMax: Math.max(prev.msMax, ms)
          };
          
          // Determine performance
          const perf = fps > 50 ? 'good' : fps < 30 ? 'bad' : 'ok';
          setPerformance(perf);
          
          return newStats;
        });
        
        prevTimeRef.current = now;
        framesRef.current = 0;
      }
      
      startTimeRef.current = now;
    };

    intervalRef.current = setInterval(updateStats, 16); // ~60fps
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const handleModeToggle = () => {
    setMode(prev => (prev + 1) % 2);
  };

  const getPerformanceColor = () => {
    switch (performance) {
      case 'good': return 'text-green-400 border-green-400';
      case 'bad': return 'text-red-400 border-red-400';
      default: return 'text-gray-400 border-gray-400';
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Stats Display */}
      <div 
        id={id}
        className="w-20 opacity-90 cursor-pointer border-2 border-black bg-black text-white text-xs font-mono"
        onClick={handleModeToggle}
      >
        {mode === 0 ? (
          // FPS Mode
          <div className="bg-blue-900 p-1">
            <div className="text-cyan-400 font-bold leading-4">FPS</div>
            <div className="relative w-full h-8 bg-cyan-400">
              {/* FPS Graph bars would go here */}
              <div className="absolute bottom-0 left-0 w-full h-full bg-gradient-to-t from-blue-800 to-blue-600"></div>
            </div>
          </div>
        ) : (
          // MS Mode
          <div className="bg-green-900 p-1">
            <div className="text-green-400 font-bold leading-4">MS</div>
            <div className="relative w-full h-8 bg-green-400">
              {/* MS Graph bars would go here */}
              <div className="absolute bottom-0 left-0 w-full h-full bg-gradient-to-t from-green-800 to-green-600"></div>
            </div>
          </div>
        )}
      </div>

      {/* Performance Message */}
      <div className={`border-2 p-2 text-sm text-right ${getPerformanceColor()}`}>
        Your canvas performance is{' '}
        <span className="font-bold">
          {performance}
        </span>
      </div>
    </div>
  );
}

export default GameStats;
