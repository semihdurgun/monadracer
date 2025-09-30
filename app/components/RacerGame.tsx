'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RacerEngine } from '@/components/RacerEngine';
import { GameStats } from '@/components/GameStats';
import Leaderboard from '@/components/Leaderboard';
import { useAccountStore } from '@/store/accountStore';


export default function RacerGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameEngineRef = useRef<RacerEngine | null>(null);
  const [gameStats, setGameStats] = useState({
    speed: 0,
    currentLapTime: 0,
    lastLapTime: 0,
    fastLapTime: 0,
    score: 0,
    lives: 3,
    isGameOver: false,
    fps: 60
  });
  
  const defaultResolution = 'fine';

  const [isLoading, setIsLoading] = useState(true);
  const [fps, setFps] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  
  // Dragging state for Game Over modal
  const [isDragging, setIsDragging] = useState(false);
  const [gameOverPosition, setGameOverPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Get account data from store
  const { user, hasUsername } = useAccountStore();

  useEffect(() => {
    if (canvasRef.current) {
      const engine = new RacerEngine(canvasRef.current);
      gameEngineRef.current = engine;
      
      engine.onStatsUpdate = (stats: any) => {
        setGameStats(stats);
      };
      
      engine.onFpsUpdate = (fps: number) => {
        setFps(fps);
      };
      
      engine.initialize().then(() => {
        setIsLoading(false);
        engine.start();
      });

      // Cleanup session on page unload/refresh
      const handleBeforeUnload = () => {
        // Clear any stored session data to prevent conflicts on refresh
        try {
          localStorage.removeItem('gameSessionId');
          sessionStorage.removeItem('gameSessionId');
        } catch (error) {
          console.warn('Failed to clear session data:', error);
        }
      };

      window.addEventListener('beforeunload', handleBeforeUnload);
      window.addEventListener('pagehide', handleBeforeUnload); // For mobile Safari

      return () => {
        engine.stop();
        window.removeEventListener('beforeunload', handleBeforeUnload);
        window.removeEventListener('pagehide', handleBeforeUnload);
      };
    }
  }, []);

  const handleRestartGame = async () => {
    if (gameEngineRef.current) {
      const success = await gameEngineRef.current.restartGame();
      if (!success) {
        console.error('Failed to restart game - could not obtain new session');
        // Could show error message to user here
        return;
      }
      
      // Reset UI state to initial values
      setGameStats({
        speed: 0,
        currentLapTime: 0,
        lastLapTime: 0,
        fastLapTime: 0,
        score: 0,
        lives: 3,
        isGameOver: false,
        fps: 60
      });
    }
  };

  // Game Over modal drag handlers
  const handleGameOverMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX - gameOverPosition.x,
      y: e.clientY - gameOverPosition.y
    });
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
  };

  const handleGameOverMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    setGameOverPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleGameOverMouseUp = () => {
    setIsDragging(false);
    document.body.style.cursor = 'default';
    document.body.style.userSelect = 'auto';
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleGameOverMouseMove);
      document.addEventListener('mouseup', handleGameOverMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleGameOverMouseMove);
        document.removeEventListener('mouseup', handleGameOverMouseUp);
      };
    }
  }, [isDragging, dragStart]);

  const resolutionOptions = {
    fine: { width: 1600, height: 1200, label: 'Fine (1600x1200)' },
    high: { width: 1280, height: 960, label: 'High (1280x960)' },
    medium: { width: 1024, height: 768, label: 'Medium (1024x768)' },
    low: { width: 640, height: 480, label: 'Low (640x480)' }
  };

  return (
    <div className="flex flex-col justify-center items-center relative min-h-screen" style={{ backgroundColor: 'rgb(0, 128, 128)' }}>
      {/* Top Right Panel - Windows 98 Style */}
      <div className="fixed top-4 right-4 z-30 flex flex-col gap-1">
        {/* Monad Games ID */}
        {user && hasUsername && (
          <div className="bg-gray-300 border-2 border-gray-400 border-t-white border-l-white text-black px-3 py-1 text-sm font-mono">
            <div>User: {user.username}</div>
            <div>ID: {user.id}</div>
          </div>
        )}
        
        {/* Buttons */}
        <button
          onClick={() => setShowLeaderboard(true)}
          className="bg-gray-300 border-2 border-gray-400 border-t-white border-l-white hover:bg-gray-200 active:border-t-gray-400 active:border-l-gray-400 active:border-b-white active:border-r-white text-black px-3 py-1 text-sm font-mono"
        >
          Leaderboard
        </button>
        
        {/* Exit Button */}
        <button
          onClick={() => window.location.reload()}
          className="bg-gray-300 border-2 border-gray-400 border-t-white border-l-white hover:bg-gray-200 active:border-t-gray-400 active:border-l-gray-400 active:border-b-white active:border-r-white text-black px-3 py-1 text-sm font-mono"
        >
          Exit Game
        </button>
      </div>

      {/* Game Area */}
      <div>
        <div className="relative">
          {/* HUD */}
          {/* Windows 98 Style HUD */}
          <div className="absolute top-0 left-0 right-0 z-10 bg-gray-300 border-b-2 border-gray-400 border-b-gray-600 text-black p-2">
            <div className="flex justify-between items-center text-sm font-mono">
              <div className="flex gap-4 items-center">
                <div className="bg-white border border-gray-400 px-2 py-1">
                  Score: {gameStats.score}
                </div>
                <div className="bg-white border border-gray-400 px-2 py-1 flex items-center gap-1">
                  Lives: 
                  {Array.from({ length: 3 }, (_, i) => (
                    <span key={i} className={i < gameStats.lives ? 'text-green-600' : 'text-red-600'}>
                      ●
                    </span>
                  ))}
                </div>
                <div className="bg-white border border-gray-400 px-2 py-1">
                  Time: {gameStats.currentLapTime.toFixed(1)}s
                </div>
              </div>
              <div className="flex gap-4 items-center">
                <div className="bg-white border border-gray-400 px-2 py-1">
                  Speed: {Math.round(gameStats.speed)} mph
                </div>
                <div className="bg-white border border-gray-400 px-2 py-1">
                  FPS: {fps}
                </div>
              </div>
            </div>
          </div>

          {/* Windows 98 Game Over Dialog - Draggable */}
          {gameStats.isGameOver && (
            <div className="absolute inset-0 z-20 bg-gray-400/50">
              <div 
                className="bg-gray-300 border-2 border-gray-400 border-t-white border-l-white p-4 min-w-80 absolute"
                style={{
                  left: `calc(50% + ${gameOverPosition.x}px)`,
                  top: `calc(50% + ${gameOverPosition.y}px)`,
                  transform: 'translate(-50%, -50%)'
                }}
              >
                {/* Title Bar - Draggable */}
                <div 
                  className="bg-blue-600 text-white px-2 py-1 mb-3 text-sm font-mono flex justify-between items-center select-none"
                  style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                  onMouseDown={handleGameOverMouseDown}
                >
                  <div className="flex items-center gap-2">
                    <img 
                      src="/assets/monracer.png" 
                      alt="MonRacer Logo" 
                      className="w-8 h-8"
                    />
                    <span>Game Over</span>
                  </div>
                  <div className="flex items-center gap-2" style={{ cursor: 'default' }}>
                    <span className='mb-2'>_</span>
                    <span>□</span>
                    <span>×</span>
                  </div>
                </div>
                
                {/* Content */}
            <div className="text-center font-mono">
              <div className="text-lg font-bold mb-2 text-black">GAME OVER</div>
              <div className="mb-4">
                <div className="bg-white border border-gray-400 p-2 mb-2 text-black">
                  Final Score: {gameStats.score}
                </div>
              </div>
                  
                  {/* Buttons */}
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={handleRestartGame}
                      className="bg-gray-300 border-2 border-gray-400 border-t-white border-l-white hover:bg-gray-200 active:border-t-gray-400 active:border-l-gray-400 active:border-b-white active:border-r-white px-4 py-1 text-sm font-mono"
                    >
                      Play Again
                    </button>
                    <button
                      onClick={() => window.location.reload()}
                      className="bg-gray-300 border-2 border-gray-400 border-t-white border-l-white hover:bg-gray-200 active:border-t-gray-400 active:border-l-gray-400 active:border-b-white active:border-r-white px-4 py-1 text-sm font-mono"
                    >
                      Exit
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Canvas */}
          <canvas
            ref={canvasRef}
            width={resolutionOptions[defaultResolution].width}
            height={resolutionOptions[defaultResolution].height}
            className="border-2 border-black"
            style={{
            //   width: '980px',
            //   height: '780px',
              maxWidth: '100vw',
              maxHeight: '85vh',
              objectFit: 'contain',
              backgroundColor: 'rgb(0, 128, 128)'
            }}
          />
          
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <div className="text-white text-xl">Loading...</div>
            </div>
          )}
        </div>
      </div>
      
      {/* Leaderboard Modal */}
      <Leaderboard 
        isOpen={showLeaderboard} 
        onClose={() => setShowLeaderboard(false)}
      />
    </div>
  );
}
