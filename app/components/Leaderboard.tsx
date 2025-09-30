'use client'
import { useState, useEffect, useRef } from 'react'
import { useAccountStore } from '@/store/accountStore'

interface LeaderboardRow {
  address: string;
  username: string;
  topScore: number;
  totalGameplay: number;
  scoreAccumulativeTotal: number;
}

interface LeaderboardProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Leaderboard({ isOpen, onClose }: LeaderboardProps) {
  const { accountAddress } = useAccountStore()
  const [rows, setRows] = useState<LeaderboardRow[]>([])
  const [isLoading, setIsLoading] = useState(false)
  
  // Dragging state
  const [isDragging, setIsDragging] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    fetchGlobalLeaderboard()
  }, [isOpen])

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    })
    document.body.style.cursor = 'grabbing'
    document.body.style.userSelect = 'none'
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
    document.body.style.cursor = 'default'
    document.body.style.userSelect = 'auto'
  }

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, dragStart])

  const fetchUsername = async (address: string): Promise<string> => {
    try {
      const url = `https://www.monadclip.fun/api/check-wallet?wallet=${address}`
      const res = await fetch(url, { cache: 'no-store' })
      if (!res.ok) return formatAddress(address)
      const data = await res.json()
      return data?.hasUsername && data?.user?.username
        ? data.user.username
        : formatAddress(address)
    } catch {
      return formatAddress(address)
    }
  }

  const fetchGlobalLeaderboard = async () => {
    setIsLoading(true)
    try {
      const explorerUrl = 'https://monad-game-explorer-api.vercel.app/game?address=0xe9e994d606f8adeaae238655df7e86af5e4ca7fd'
      const res = await fetch(explorerUrl, { cache: 'no-store' })
      const data = await res.json()
      const sorted = (data?.players || [])
        .slice()
        .sort((a: any, b: any) => b.topScore - a.topScore)
        .slice(0, 20)
      
      const usernamePromises = sorted.map((p: any) => fetchUsername(p.playerAddress))
      const usernames = await Promise.all(usernamePromises)
      const table: LeaderboardRow[] = sorted.map((p: any, i: number) => ({
        address: p.playerAddress,
        username: usernames[i],
        topScore: p.topScore,
        totalGameplay: p.totalGameplay,
        scoreAccumulativeTotal: p.scoreAccumulativeTotal,
      }))
      setRows(table)
    } catch (e) {
      console.error('Leaderboard fetch error:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-gray-400/50 z-50 p-4">
      <div 
        ref={modalRef}
        className="bg-gray-300 border-2 border-gray-400 border-t-white border-l-white w-full max-w-4xl max-h-[90vh] overflow-hidden font-mono absolute"
        style={{
          left: `calc(50% + ${position.x}px)`,
          top: `calc(50% + ${position.y}px)`,
          transform: 'translate(-50%, -50%)'
        }}
      >
                {/* Windows 98 Title Bar - Draggable */}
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
                    <span>Leaderboard</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span style={{ cursor: 'default', marginBottom: '10px', marginRight: '5px' }}>_</span>
                    <span style={{ cursor: 'default' }}>□</span>
                    <button
                      onClick={onClose}
                      className="hover:bg-red-600 px-1"
                      style={{ cursor: 'pointer' }}
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      ×
                    </button>
                  </div>
                </div>
        
        {/* Content */}
        <div className="p-4 bg-white border-2 border-gray-400 border-t-gray-600 border-l-gray-600 h-96 overflow-y-auto">
          {isLoading ? (
            <div className="text-center py-8 text-black">Loading...</div>
          ) : (
            <table className="w-full text-sm text-black">
              <thead>
                <tr className="bg-gray-300 border border-gray-400">
                  <th className="px-2 py-1 text-left border-r border-gray-400 text-black font-bold">Rank</th>
                  <th className="px-2 py-1 text-left border-r border-gray-400 text-black font-bold">Player</th>
                  <th className="px-2 py-1 text-right border-r border-gray-400 text-black font-bold">Top Score</th>
                  <th className="px-2 py-1 text-right text-black font-bold">Total Games</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr 
                    key={row.address} 
                    className={`border-b border-gray-400 ${
                      row.address === accountAddress ? 'bg-yellow-200' : 'hover:bg-gray-100'
                    }`}
                  >
                    <td className="px-2 py-1 border-r border-gray-400 text-black font-bold">#{index + 1}</td>
                    <td className="px-2 py-1 border-r border-gray-400 text-black">{row.username}</td>
                    <td className="px-2 py-1 text-right border-r border-gray-400 text-black font-bold">{row.topScore.toLocaleString()}</td>
                    <td className="px-2 py-1 text-right text-black">{row.totalGameplay}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        
        {/* Bottom Bar */}
        <div className="bg-gray-300 border-t-2 border-gray-400 border-t-white px-2 py-1 flex justify-between items-center text-sm">
          <span className="text-black font-bold">Total Players: {rows.length}</span>
          <button
            onClick={fetchGlobalLeaderboard}
            className="bg-gray-300 border border-gray-400 border-t-white border-l-white hover:bg-gray-200 px-2 py-0 text-black font-bold"
          >
            Refresh
          </button>
        </div>
      </div>
    </div>
  )
}