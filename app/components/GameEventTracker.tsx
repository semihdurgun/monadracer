export interface GameEvent {
  type: 'distance' | 'obstacle_hit' | 'car_crash' | 'game_over' | 'game_start';
  timestamp: number;
  data: {
    score?: number;
    position?: number;
    speed?: number;
    lives?: number;
    sessionId?: string;
  };
}

export class GameEventTracker {
  private events: GameEvent[] = [];
  private sessionId: string = '';
  private startTime: number;
  private lastDistanceSubmit: number = 0;
  private sessionUsed: boolean = false;
  private sessionChallenge: string = '';
  private sessionValid: boolean = false;
  
  constructor() {
    this.startTime = Date.now();
    // Don't generate session here - request from server instead
    
    // Clean up any old session data on page load/refresh
    this.cleanupOldSession();
  }

  // Clean up old session data from localStorage/sessionStorage
  private cleanupOldSession() {
    try {
      // Clear any old session data that might be stored
      if (typeof window !== 'undefined') {
        localStorage.removeItem('gameSessionId');
        sessionStorage.removeItem('gameSessionId');
        sessionStorage.removeItem('gameSessionChallenge');
      }
    } catch (error) {
      console.warn('Failed to cleanup old session data:', error);
    }
  }

  // Request secure session from server
  async requestSession(): Promise<boolean> {
    try {
      const response = await fetch('/api/start-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        console.error('Failed to get session from server:', response.status);
        return false;
      }

      const sessionData = await response.json();
      
      this.sessionId = sessionData.sessionId;
      this.sessionChallenge = sessionData.challenge;
      this.sessionValid = true;
      this.sessionUsed = false;
      
      console.log('✅ Secure session obtained:', {
        sessionId: this.sessionId.slice(0, 8) + '...',
        expiresAt: new Date(sessionData.expiresAt).toISOString(),
        fingerprint: sessionData.fingerprint
      });
      
      return true;
    } catch (error) {
      console.error('Session request failed:', error);
      return false;
    }
  }

  // Check if we have a valid session
  hasValidSession(): boolean {
    return this.sessionValid && this.sessionId.length > 0 && !this.sessionUsed;
  }

  // Track distance traveled (called every 500 units)
  trackDistance(position: number, score: number) {
    // Only submit every 2000 units to reduce spam significantly
    if (position - this.lastDistanceSubmit >= 2000) {
      const event: GameEvent = {
        type: 'distance',
        timestamp: Date.now(),
        data: {
          score,
          position,
          sessionId: this.sessionId
        }
      };
      
      this.events.push(event);
      // Send distance events to server too for validation
      this.sendEventToServer(event);
      this.lastDistanceSubmit = position;
    }
  }

  // Track obstacle collision
  trackObstacleHit(score: number, lives: number, speed: number) {
    this.addEvent('obstacle_hit', {
      score,
      lives,
      speed,
      sessionId: this.sessionId
    });
  }

  // Track car crash
  trackCarCrash(score: number, lives: number, speed: number) {
    this.addEvent('car_crash', {
      score,
      lives,
      speed,
      sessionId: this.sessionId
    });
  }

  // Track game start
  trackGameStart() {
    console.log('🎮 Tracking game start with session:', this.sessionId.slice(0, 8) + '...');
    this.addEvent('game_start', {
      sessionId: this.sessionId
    });
  }

  // Track game over and submit final score (only once per session)
  async trackGameOver(finalScore: number, totalTime: number): Promise<boolean> {
    // Prevent multiple submissions for same session
    if (this.sessionUsed) {
      console.warn('⚠️ Attempted to submit score for already used session');
      return false;
    }

    this.addEvent('game_over', {
      score: finalScore,
      sessionId: this.sessionId
    });

    // Mark session as used BEFORE submission
    this.sessionUsed = true;

    // Submit to server with validation (can only be done once per session)
    const success = await this.submitScore(finalScore, totalTime);
    
    if (!success) {
      // If submission failed, don't allow retry with same session
      console.warn('❌ Score submission failed - session invalidated');
    }
    
    return success;
  }

  // Get filtered events for submission (only important ones)
  private getImportantEvents() {
    return this.events.filter(event => 
      event.type === 'game_start' || 
      event.type === 'obstacle_hit' || 
      event.type === 'car_crash' || 
      event.type === 'game_over' ||
      (event.type === 'distance' && event.data.score && event.data.score % 100 === 0) // Only milestone scores
    );
  }

  private addEvent(type: GameEvent['type'], data: GameEvent['data']) {
    const event: GameEvent = {
      type,
      timestamp: Date.now(),
      data
    };
    
    this.events.push(event);
    
    // Send to server immediately for critical events
    if (type === 'game_start' || type === 'obstacle_hit' || type === 'car_crash' || type === 'game_over') {
      this.sendEventToServer(event);
    }
  }

  private async sendEventToServer(event: GameEvent) {
    try {
      const response = await fetch('/api/game-events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          event,
          signature: this.generateEventSignature(event)
        })
      });
      
      if (!response.ok) {
        console.warn('❌ Failed to send game event:', event.type, response.status);
      }
    } catch (error) {
      console.warn('❌ Network error sending game event:', error);
    }
  }

  private generateEventSignature(event: GameEvent): string {
    // Simple client-side signature (server will validate with secret)
    const dataString = JSON.stringify(event) + this.sessionId;
    return btoa(dataString).slice(0, 16);
  }

  private async submitScore(finalScore: number, totalTime: number): Promise<boolean> {
    const importantEvents = this.getImportantEvents();
    const gameplayData = {
      sessionId: this.sessionId,
      finalScore,
      totalTime,
      gameplayDuration: Date.now() - this.startTime,
      eventCount: importantEvents.length, // Use filtered count
      events: importantEvents, // Use filtered events
      clientHash: this.generateGameplayHash(finalScore, totalTime)
    };

    try {
      const response = await fetch('/api/submit-score', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(gameplayData)
      });

      const result = await response.json();
      return result.success === true;
    } catch (error) {
      console.error('Score submission failed:', error);
      return false;
    }
  }

  private generateGameplayHash(score: number, time: number): string {
    // Client-side hash for basic validation
    const gameData = {
      sessionId: this.sessionId,
      score,
      time,
      eventCount: this.events.length,
      duration: Date.now() - this.startTime
    };
    
    const dataString = JSON.stringify(gameData);
    return btoa(dataString).slice(0, 24);
  }

  // Reset for new game - request new session from server
  async reset(): Promise<boolean> {
    this.events = [];
    this.startTime = Date.now();
    this.lastDistanceSubmit = 0;
    this.sessionUsed = false;
    this.sessionValid = false;
    this.sessionId = '';
    this.sessionChallenge = '';
    
    // Request new secure session from server
    const sessionObtained = await this.requestSession();
    if (sessionObtained) {
      this.trackGameStart();
    }
    
    return sessionObtained;
  }
}
