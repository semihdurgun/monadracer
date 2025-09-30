import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { activeSessions, GameSession } from '@/lib/session-store';

const SERVER_SECRET = process.env.GAME_SERVER_SECRET || 'default-secret-change-in-production';

// Generate hardware/browser fingerprint from headers
function generateClientFingerprint(request: NextRequest): string {
  const userAgent = request.headers.get('user-agent') || '';
  const acceptLanguage = request.headers.get('accept-language') || '';
  const acceptEncoding = request.headers.get('accept-encoding') || '';
  const connection = request.headers.get('connection') || '';
  
  const fingerprintData = userAgent + acceptLanguage + acceptEncoding + connection;
  return crypto.createHash('sha256').update(fingerprintData).digest('hex').slice(0, 16);
}

// Generate cryptographically secure session ID
function generateSecureSessionId(clientFingerprint: string, ipAddress: string, timestamp: number): string {
  const randomBytes = crypto.randomBytes(16).toString('hex');
  const baseData = `${clientFingerprint}${ipAddress}${timestamp}${randomBytes}${SERVER_SECRET}`;
  
  return crypto.createHash('sha256').update(baseData).digest('hex').slice(0, 24);
}

// Generate challenge for session validation
function generateChallenge(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function POST(request: NextRequest) {
  try {
    const clientIP = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     '127.0.0.1';
    
    // Generate client fingerprint from browser headers
    const clientFingerprint = generateClientFingerprint(request);
    
    // Clean up expired sessions first
    const now = Date.now();
    let cleanedCount = 0;
    for (const [sessionId, session] of activeSessions.entries()) {
      if (now > session.expiresAt) {
        activeSessions.delete(sessionId);
        cleanedCount++;
      }
    }

    // Check for unused/inactive sessions from same client and clean them up
    const clientSessions = Array.from(activeSessions.values())
      .filter(session => session.clientFingerprint === clientFingerprint || session.ipAddress === clientIP);
    
    // Remove old unused sessions (not started or no recent activity)
    const unusedSessions = clientSessions.filter(session => 
      !session.gameStarted && (now - session.lastActivity > 60000) // 1 minute inactive
    );
    
    for (const session of unusedSessions) {
      activeSessions.delete(session.sessionId);
      cleanedCount++;
    }

    // Recount after cleanup
    const activeClientSessions = Array.from(activeSessions.values())
      .filter(session => session.clientFingerprint === clientFingerprint || session.ipAddress === clientIP);
    
    console.log('🧹 Session cleanup for client:', {
      fingerprint: clientFingerprint.slice(0, 8) + '...',
      cleanedSessions: cleanedCount,
      remainingActiveSessions: activeClientSessions.length,
      totalActiveSessions: activeSessions.size
    });
    
    // More lenient limit - allow 5 sessions but clean aggressively
    if (activeClientSessions.length >= 5) {
      // Force cleanup of oldest sessions
      const oldestSessions = activeClientSessions
        .sort((a, b) => a.createdAt - b.createdAt)
        .slice(0, activeClientSessions.length - 3); // Keep only 3 newest
        
      for (const session of oldestSessions) {
        activeSessions.delete(session.sessionId);
        console.log('🗑️ Force cleaned old session:', session.sessionId.slice(0, 8) + '...');
      }
    }
    
    const timestamp = Date.now();
    const sessionId = generateSecureSessionId(clientFingerprint, clientIP, timestamp);
    const challenge = generateChallenge();
    
    // Store session with 10 minute expiry and game state tracking
    activeSessions.set(sessionId, {
      sessionId,
      createdAt: timestamp,
      clientFingerprint,
      ipAddress: clientIP,
      challenge,
      used: false,
      expiresAt: timestamp + 600000, // 10 minutes
      gameStarted: false,
      lastActivity: timestamp,
      gameEvents: [],
      minRequiredEvents: 3 // Minimum: game_start, some gameplay, game_over
    });
    
    console.log('🎮 New game session created:', {
      sessionId: sessionId.slice(0, 8) + '...',
      fingerprint: clientFingerprint.slice(0, 8) + '...',
      ip: clientIP,
      expiresIn: '10 minutes',
      totalActiveSessions: activeSessions.size
    });
    
    return NextResponse.json({
      sessionId,
      challenge,
      expiresAt: timestamp + 600000,
      fingerprint: clientFingerprint.slice(0, 8) // Send partial fingerprint for client verification
    });
    
  } catch (error) {
    console.error('Session creation error:', error);
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 });
  }
}

// GET endpoint to check session status
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('sessionId');
  
  if (!sessionId || !activeSessions.has(sessionId)) {
    return NextResponse.json({ valid: false, reason: 'Session not found' });
  }
  
  const session = activeSessions.get(sessionId)!;
  const now = Date.now();
  
  if (now > session.expiresAt) {
    activeSessions.delete(sessionId);
    return NextResponse.json({ valid: false, reason: 'Session expired' });
  }
  
  if (session.used) {
    return NextResponse.json({ valid: false, reason: 'Session already used' });
  }
  
  return NextResponse.json({ 
    valid: true, 
    expiresIn: session.expiresAt - now,
    fingerprint: session.clientFingerprint.slice(0, 8)
  });
}

// Aggressive cleanup of expired and unused sessions
setInterval(() => {
  const now = Date.now();
  let cleaned = 0;
  
  for (const [sessionId, session] of activeSessions.entries()) {
    // Clean expired sessions
    if (now > session.expiresAt) {
      activeSessions.delete(sessionId);
      cleaned++;
      continue;
    }
    
    // Clean unused sessions older than 2 minutes
    if (!session.gameStarted && (now - session.lastActivity > 120000)) {
      activeSessions.delete(sessionId);
      cleaned++;
      continue;
    }
    
    // Clean sessions with no recent activity (5 minutes)
    if (now - session.lastActivity > 300000) {
      activeSessions.delete(sessionId);
      cleaned++;
    }
  }
  
  if (cleaned > 0) {
    console.log(`🧹 Auto-cleaned ${cleaned} sessions. Active: ${activeSessions.size}`);
  }
}, 30000); // Clean every 30 seconds (more aggressive)
