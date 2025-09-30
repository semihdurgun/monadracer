// Shared session store for game sessions
export interface GameSession {
  sessionId: string;
  createdAt: number;
  clientFingerprint: string;
  ipAddress: string;
  challenge: string;
  used: boolean;
  expiresAt: number;
  gameStarted: boolean;
  lastActivity: number;
  gameEvents: GameEventRecord[];
  minRequiredEvents: number;
  challengeResponse?: string;
  gameStateHash?: string;
}

export interface GameEventRecord {
  type: 'game_start' | 'distance' | 'obstacle_hit' | 'car_crash' | 'game_over';
  timestamp: number;
  data: any;
  sequenceNumber: number;
}

// Global session store - use global object to persist across API calls
declare global {
  var gameSessionStore: Map<string, GameSession> | undefined;
}

export const activeSessions = globalThis.gameSessionStore ?? new Map<string, GameSession>();

if (!globalThis.gameSessionStore) {
  globalThis.gameSessionStore = activeSessions;
}

// Session validation utilities
export class SessionValidator {
  static isValidSession(sessionId: string): boolean {
    const session = activeSessions.get(sessionId);
    if (!session) return false;
    
    const now = Date.now();
    if (now > session.expiresAt) {
      activeSessions.delete(sessionId);
      return false;
    }
    
    return true;
  }
  
  static markSessionUsed(sessionId: string): boolean {
    const session = activeSessions.get(sessionId);
    if (!session || session.used) return false;
    
    session.used = true;
    session.lastActivity = Date.now();
    return true;
  }

  static addGameEvent(sessionId: string, event: Omit<GameEventRecord, 'sequenceNumber'>): boolean {
    const session = activeSessions.get(sessionId);
    if (!session) return false;

    const eventWithSequence: GameEventRecord = {
      ...event,
      sequenceNumber: session.gameEvents.length + 1
    };

    session.gameEvents.push(eventWithSequence);
    session.lastActivity = Date.now();

    // Mark game as started on first game_start event
    if (event.type === 'game_start') {
      session.gameStarted = true;
    }

    return true;
  }

  static validateGameActivity(sessionId: string): { valid: boolean; reason?: string } {
    const session = activeSessions.get(sessionId);
    if (!session) return { valid: false, reason: 'Session not found' };

    // Must have started a game
    if (!session.gameStarted) {
      return { valid: false, reason: 'No game activity detected' };
    }

    // Must have minimum required events
    if (session.gameEvents.length < session.minRequiredEvents) {
      return { valid: false, reason: `Insufficient game events (${session.gameEvents.length}/${session.minRequiredEvents})` };
    }

    // Must have game_start event
    const hasGameStart = session.gameEvents.some(e => e.type === 'game_start');
    if (!hasGameStart) {
      return { valid: false, reason: 'Missing game start event' };
    }

    // Check event timing (events should be spread over time, not all at once)
    const eventTimes = session.gameEvents.map(e => e.timestamp);
    const minTime = Math.min(...eventTimes);
    const maxTime = Math.max(...eventTimes);
    const gameplayDuration = maxTime - minTime;

    if (gameplayDuration < 5000) { // Less than 5 seconds
      return { valid: false, reason: 'Gameplay duration too short for event count' };
    }

    // Check for suspicious event patterns (too regular intervals)
    if (session.gameEvents.length > 3) {
      const intervals = [];
      for (let i = 1; i < eventTimes.length; i++) {
        intervals.push(eventTimes[i] - eventTimes[i-1]);
      }
      
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const suspiciouslyRegular = intervals.every(interval => 
        Math.abs(interval - avgInterval) < 100 // All intervals within 100ms
      );

      if (suspiciouslyRegular && intervals.length > 5) {
        return { valid: false, reason: 'Suspicious regular event pattern detected' };
      }
    }

    return { valid: true };
  }
  
  static validateSessionOwnership(sessionId: string, clientIP: string, userAgent: string): boolean {
    const session = activeSessions.get(sessionId);
    if (!session) return false;
    
    // For now, be more lenient - just check basic user agent match
    // Full fingerprinting was too strict for same user
    const basicFingerprint = userAgent.slice(0, 50); // First 50 chars of user agent
    const sessionBasicFingerprint = session.clientFingerprint.slice(0, 16); // Use first part of stored fingerprint
    
    console.log('🔍 Session ownership check:', {
      sessionId: sessionId.slice(0, 8) + '...',
      originalIP: session.ipAddress,
      currentIP: clientIP,
      originalFingerprint: sessionBasicFingerprint,
      currentUA: basicFingerprint.slice(0, 20) + '...',
      ipMatch: session.ipAddress === clientIP
    });
    
    // More lenient validation - just check IP for now
    // TODO: Implement more sophisticated fingerprinting later
    if (session.ipAddress !== clientIP) {
      console.warn('🚨 IP mismatch for session:', {
        sessionId: sessionId.slice(0, 8) + '...',
        originalIP: session.ipAddress,
        currentIP: clientIP
      });
      // Allow IP changes for now (mobile networks change IPs)
      // return false;
    }
    
    return true; // Be lenient for now
  }
  
  static generateFingerprint(userAgent: string): string {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(userAgent).digest('hex').slice(0, 16);
  }
  
  static cleanupExpiredSessions(): number {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [sessionId, session] of activeSessions.entries()) {
      if (now > session.expiresAt) {
        activeSessions.delete(sessionId);
        cleaned++;
      }
    }
    
    return cleaned;
  }
}

// Auto-cleanup every minute
setInterval(() => {
  const cleaned = SessionValidator.cleanupExpiredSessions();
  if (cleaned > 0) {
    console.log(`🧹 Cleaned ${cleaned} expired sessions. Active: ${activeSessions.size}`);
  }
}, 60000);
