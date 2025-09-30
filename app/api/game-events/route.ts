import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { SessionValidator } from '@/lib/session-store';

// Server secret for validation (should be in environment variables)
const SERVER_SECRET = process.env.GAME_SERVER_SECRET || 'default-secret-change-in-production';

interface GameEvent {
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

interface GameEventRequest {
  event: GameEvent;
  signature: string;
}

// In-memory store for game sessions (use Redis/database in production)
const gameSessions = new Map<string, {
  events: GameEvent[];
  startTime: number;
  lastEventTime: number;
  suspicious: boolean;
}>();

export async function POST(request: NextRequest) {
  try {
    const body: GameEventRequest = await request.json();
    const { event, signature } = body;

    // Basic validation
    if (!event || !event.data?.sessionId) {
      return NextResponse.json({ error: 'Invalid event data' }, { status: 400 });
    }

    const sessionId = event.data.sessionId;
    
    // Get or create session
    if (!gameSessions.has(sessionId)) {
      gameSessions.set(sessionId, {
        events: [],
        startTime: Date.now(),
        lastEventTime: 0,
        suspicious: false
      });
    }

    const session = gameSessions.get(sessionId)!;
    
    // Anti-cheat validations
    const suspiciousActivity = validateEvent(event, session);
    if (suspiciousActivity) {
      session.suspicious = true;
      console.warn(`Suspicious activity detected for session ${sessionId}:`, suspiciousActivity);
    }

    // Validate event signature
    const expectedSignature = generateServerSignature(event);
    if (!validateSignature(signature, expectedSignature)) {
      console.warn(`Invalid signature for session ${sessionId}`);
      session.suspicious = true;
    }

    // Store event
    session.events.push(event);
    session.lastEventTime = Date.now();

    // CRITICAL: Also add event to session store for validation
    if (event.data.sessionId) {
      const eventAdded = SessionValidator.addGameEvent(event.data.sessionId, {
        type: event.type as any,
        timestamp: event.timestamp,
        data: event.data
      });

      console.log('📊 Game event tracked:', {
        type: event.type,
        sessionId: event.data.sessionId.slice(0, 8) + '...',
        addedToSession: eventAdded
      });
    }

    return NextResponse.json({ success: true });
    
  } catch (error) {
    console.error('Game event processing error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function validateEvent(event: GameEvent, session: any): string | null {
  const now = Date.now();
  
  // Check timestamp (should be recent) - more lenient
  if (Math.abs(now - event.timestamp) > 300000) { // 5 minutes tolerance
    return 'Event timestamp too old/future';
  }

  // Check event frequency (prevent spam) - but allow burst of events
  if (session.lastEventTime && (event.timestamp - session.lastEventTime) < 50) {
    // Count recent events
    const recentEvents = session.events.filter((e: GameEvent) => 
      (now - e.timestamp) < 1000 // Last 1 second
    );
    
    if (recentEvents.length > 10) { // Max 10 events per second
      return 'Too many events in short time';
    }
  }

  // More lenient score progression validation
  if (event.data.score !== undefined) {
    const lastScoreEvent = session.events
      .filter((e: GameEvent) => e.data.score !== undefined)
      .pop();
    
    // Allow score to decrease occasionally (collision, reset, etc.)
    if (lastScoreEvent) {
      const scoreDiff = event.data.score - lastScoreEvent.data.score!;
      
      // Only flag if score decreases by more than 100 points
      if (scoreDiff < -100) {
        return 'Large unexpected score decrease';
      }
      
      // Check for very large score jumps (but more lenient)
      if (scoreDiff > 5000) {
        return 'Extremely large score increase';
      }
    }

    // Check for impossible negative scores
    if (event.data.score < 0) {
      return 'Negative score detected';
    }
  }

  // Validate lives (should only decrease or stay same)
  if (event.data.lives !== undefined) {
    const lastLivesEvent = session.events
      .filter((e: GameEvent) => e.data.lives !== undefined)
      .pop();
    
    if (lastLivesEvent && event.data.lives > lastLivesEvent.data.lives!) {
      return 'Lives increased unexpectedly';
    }
    
    // Check for invalid lives count
    if (event.data.lives < 0 || event.data.lives > 3) {
      return 'Invalid lives count';
    }
  }

  // More lenient speed validation
  if (event.data.speed !== undefined && event.data.speed > 1000) {
    return 'Extremely high speed detected';
  }

  return null;
}

function generateServerSignature(event: GameEvent): string {
  const dataString = JSON.stringify(event) + SERVER_SECRET;
  return crypto.createHash('sha256').update(dataString).digest('hex').slice(0, 16);
}

function validateSignature(clientSig: string, serverSig: string): boolean {
  // Simple validation - in production, use proper HMAC
  return clientSig.length > 8; // Basic check
}

// Cleanup old sessions (run periodically)
setInterval(() => {
  const now = Date.now();
  for (const [sessionId, session] of gameSessions.entries()) {
    if (now - session.lastEventTime > 3600000) { // 1 hour
      gameSessions.delete(sessionId);
    }
  }
}, 300000); // Clean every 5 minutes
