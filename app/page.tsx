"use client";
import React, { useState, useEffect } from 'react';
import RacerGame from '@/components/RacerGame';
import { useAccountStore } from '@/store/accountStore';
import { useAuth } from '@/hooks/useAuth';
import { usePrivy } from "@privy-io/react-auth";

export default function Home() {
  const { user, hasUsername } = useAccountStore();
  const { isAuthenticated } = useAuth();
  const { login, logout, authenticated } = usePrivy();
  const [forceShowGame, setForceShowGame] = useState(false);
  
  // Dragging state for login modal
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Show game if user is authenticated and has username, or if manually triggered
  const showGame = (isAuthenticated && user && hasUsername) || forceShowGame;
  
  // Drag handlers for login modal
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    document.body.style.cursor = 'default';
    document.body.style.userSelect = 'auto';
  };

  // Effect for drag event listeners
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragStart]);

  // If authenticated and has username, show the game
  if (showGame) {
    return <RacerGame />;
  }

  return (
    <div className="min-h-screen font-mono" style={{ backgroundColor: 'rgb(0, 128, 128)' }}>
      {/* Windows 98 Login Window - Draggable */}
      <div 
        className="bg-gray-300 border-2 border-gray-400 border-t-white border-l-white w-full max-w-md absolute"
        style={{
          left: `calc(50% + ${position.x}px)`,
          top: `calc(50% + ${position.y}px)`,
          transform: 'translate(-50%, -50%)'
        }}
      >
        {/* Title Bar - Draggable */}
        <div 
          className="bg-blue-600 text-white px-2 py-1 flex items-center justify-between text-sm select-none"
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-2">
            <img 
              src="/assets/monracer.png" 
              alt="MonRacer Logo" 
              className="w-8 h-8"
            />
            <span>Monracer - Login</span>
          </div>
          <div className="flex items-center gap-2 font-mono" style={{ cursor: 'default' }}>
            <span className='mb-2'>_</span>
            <span>□</span>
            <span>×</span>
          </div>
        </div>
        
        {/* Content */}
        <div className="p-6">
          {/* Logo */}
          <div className="text-center mb-6">
            <div className="bg-black text-green-400 p-4 border border-gray-600 font-mono text-xl">
              MONRACER.EXE
            </div>
          </div>
          
          {/* Status */}
          <div className="mb-4">
                  <div className="bg-white border border-gray-400 p-3 text-sm">
                    {authenticated ? (
                      user && hasUsername ? (
                        <div>
                          <div className="text-green-700">● Connected</div>
                          <div className="text-black">User: {user.username}</div>
                          <div className="text-black">ID: {user.id}</div>
                        </div>
                      ) : (
                        <div className="text-yellow-700">● Setting up username...</div>
                      )
                    ) : (
                      <div className="text-red-700">● Not connected</div>
                    )}
                  </div>
          </div>
          
          {/* Buttons */}
          <div className="space-y-2">
            {!authenticated ? (
              <button
                onClick={login}
                className="w-full bg-gray-300 border-2 border-gray-400 border-t-white border-l-white hover:bg-gray-200 active:border-t-gray-400 active:border-l-gray-400 active:border-b-white active:border-r-white px-4 py-2 text-sm font-bold"
              >
                Connect Monad Games ID
              </button>
            ) : (
              <>
                {user && hasUsername && (
                  <button
                    onClick={() => setForceShowGame(true)}
                    className="w-full bg-gray-300 text-black border-2 border-gray-400 border-t-white border-l-white hover:bg-gray-200 active:border-t-gray-400 active:border-l-gray-400 active:border-b-white active:border-r-white px-4 py-2 text-sm font-bold"
                  >
                    Start Game
                  </button>
                )}
                <button
                  onClick={logout}
                  className="w-full bg-gray-300 text-black border-2 border-gray-400 border-t-white border-l-white hover:bg-gray-200 active:border-t-gray-400 active:border-l-gray-400 active:border-b-white active:border-r-white px-4 py-2 text-sm font-bold"
                >
                  Disconnect
                </button>
              </>
            )}
          </div>
          
          {/* Footer */}
          <div className="mt-4 pt-4 border-t border-gray-400 text-xs text-black text-center">
            MonRacer v1.0 - Racing Game
          </div>
        </div>
      </div>
    </div>
  );
}