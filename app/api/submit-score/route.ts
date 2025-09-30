import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { activeSessions, SessionValidator } from '@/lib/session-store';

const SERVER_SECRET = process.env.GAME_SERVER_SECRET || 'default-secret-change-in-production';

interface ScoreSubmission {
  sessionId: string;
  finalScore: number;
  totalTime: number;
  gameplayDuration: number;
  eventCount: number;
  events: any[];
  clientHash: string;
}

// In-memory leaderboard (use database in production)
const leaderboard = new Map<string, {
  score: number;
  timestamp: number;
  sessionId: string;
  verified: boolean;
}>();

// Track submitted sessions to prevent reuse
const submittedSessions = new Map<string, {
  submittedAt: number;
  finalScore: number;
  scoreToken?: string;
  serverHash?: string;
  ipAddress?: string;
}>();

// Track IP-based rate limiting
const ipSubmissions = new Map<string, {
  count: number;
  lastSubmission: number;
  resetTime: number;
}>();

export async function POST(request: NextRequest) {
  try {
    const submission: ScoreSubmission = await request.json();
    
    // Get client info for validation
    const clientIP = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown';
    const userAgent = request.headers.get('user-agent') || '';
    
    // Basic validation
    if (!submission.sessionId || submission.finalScore < 0) {
      return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
    }

    // CRITICAL: Validate session exists and is server-generated
    console.log('🔍 Validating session:', {
      sessionId: submission.sessionId.slice(0, 8) + '...',
      totalActiveSessions: activeSessions.size,
      sessionExists: activeSessions.has(submission.sessionId),
      ip: clientIP
    });

    if (!SessionValidator.isValidSession(submission.sessionId)) {
      console.log('🚨 BLOCKED: Invalid or expired session:', {
        sessionId: submission.sessionId.slice(0, 8) + '...',
        ip: clientIP,
        totalActiveSessions: activeSessions.size,
        allSessionIds: Array.from(activeSessions.keys()).map(id => id.slice(0, 8) + '...')
      });
      return NextResponse.json({ 
        error: 'FORBIDDEN: Invalid session',
        reason: 'Session not found or expired',
        code: 'INVALID_SESSION'
      }, { status: 403 });
    }

    // CRITICAL: Validate session ownership (prevent session hijacking)
    if (!SessionValidator.validateSessionOwnership(submission.sessionId, clientIP, userAgent)) {
      console.log('🚨 BLOCKED: Session ownership validation failed:', {
        sessionId: submission.sessionId.slice(0, 8) + '...',
        ip: clientIP,
        userAgent: userAgent.slice(0, 50) + '...'
      });
      return NextResponse.json({ 
        error: 'FORBIDDEN: Session ownership mismatch',
        reason: 'This session belongs to a different client',
        code: 'SESSION_HIJACK_ATTEMPT'
      }, { status: 403 });
    }

    // CRITICAL: Validate game activity (prevent fake sessions)
    const gameActivityCheck = SessionValidator.validateGameActivity(submission.sessionId);
    if (!gameActivityCheck.valid) {
      console.log('🚨 BLOCKED: Invalid game activity:', {
        sessionId: submission.sessionId.slice(0, 8) + '...',
        reason: gameActivityCheck.reason,
        ip: clientIP
      });
      return NextResponse.json({ 
        error: 'FORBIDDEN: Invalid game activity',
        reason: gameActivityCheck.reason,
        code: 'NO_GAME_ACTIVITY'
      }, { status: 403 });
    }

    // CRITICAL: Mark session as used (atomic operation)
    if (!SessionValidator.markSessionUsed(submission.sessionId)) {
      console.log('🚨 BLOCKED: Session already used:', {
        sessionId: submission.sessionId.slice(0, 8) + '...',
        ip: clientIP
      });
      return NextResponse.json({ 
        error: 'FORBIDDEN: Session already consumed',
        reason: 'This session has already been used for score submission',
        code: 'SESSION_ALREADY_USED'
      }, { status: 403 });
    }

    // STRICT session check - prevent ANY reuse
    if (submittedSessions.has(submission.sessionId)) {
      const existingSubmission = submittedSessions.get(submission.sessionId)!;
      const timeDiff = Date.now() - existingSubmission.submittedAt;
      
      console.log('🚨 BLOCKED: Session reuse attempt:', {
        sessionId: submission.sessionId.slice(0, 8) + '...',
        originalScore: existingSubmission.finalScore,
        newScore: submission.finalScore,
        timeDiffMinutes: Math.floor(timeDiff / 60000),
        originalIP: existingSubmission.ipAddress,
        newIP: clientIP,
        scoreToken: existingSubmission.scoreToken?.slice(0, 8) + '...'
      });
      
      // Log potential cheating attempt
      if (submission.finalScore !== existingSubmission.finalScore) {
        console.log('🚨 POTENTIAL CHEAT: Different score for same session');
      }
      
      return NextResponse.json({ 
        error: 'FORBIDDEN: Session expired',
        reason: 'This game session has already been completed',
        code: 'SESSION_ALREADY_USED'
      }, { status: 403 }); // 403 Forbidden instead of 400
    }

    // Rate limiting per IP
    const now = Date.now();
    const ipLimit = ipSubmissions.get(clientIP);
    
    if (ipLimit) {
      // Reset counter every hour
      if (now > ipLimit.resetTime) {
        ipLimit.count = 0;
        ipLimit.resetTime = now + 3600000; // 1 hour
      }
      
      // Check rate limit (max 10 submissions per hour per IP)
      if (ipLimit.count >= 10) {
        console.log('🚨 Rate limit exceeded:', {
          ip: clientIP,
          count: ipLimit.count,
          lastSubmission: new Date(ipLimit.lastSubmission).toISOString()
        });
        return NextResponse.json({ 
          error: 'Rate limit exceeded',
          reason: 'Too many submissions from this IP'
        }, { status: 429 });
      }
      
      // Check minimum time between submissions (30 seconds)
      if (now - ipLimit.lastSubmission < 30000) {
        return NextResponse.json({ 
          error: 'Submission too frequent',
          reason: 'Wait at least 30 seconds between submissions'
        }, { status: 429 });
      }
      
      ipLimit.count++;
      ipLimit.lastSubmission = now;
    } else {
      ipSubmissions.set(clientIP, {
        count: 1,
        lastSubmission: now,
        resetTime: now + 3600000
      });
    }

    // Validate gameplay data (very lenient - only basic checks)
    const validation = validateGameplay(submission);
    if (!validation.valid) {
      return NextResponse.json({ 
        error: 'Invalid gameplay data',
        reason: validation.reason
      }, { status: 400 });
    }

    // Generate server hash for verification
    const serverHash = generateServerHash(submission);
    const hashMatch = validateClientHash(submission.clientHash, serverHash);

    // Generate unique score token (server-side verification)
    const timestamp = Date.now();
    const scoreToken = generateScoreToken(submission.finalScore, submission.sessionId, timestamp);
    
    // Store score with enhanced verification
    const scoreEntry = {
      score: submission.finalScore,
      timestamp: timestamp,
      sessionId: submission.sessionId,
      verified: hashMatch && validation.valid,
      scoreToken: scoreToken, // Server-generated token
      serverHash: serverHash, // Server-calculated hash
      ipAddress: clientIP
    };

    // IMMEDIATELY mark session as used (before any other operations)
    submittedSessions.set(submission.sessionId, {
      submittedAt: timestamp,
      finalScore: submission.finalScore,
      ipAddress: clientIP,
      scoreToken: scoreToken,
      serverHash: serverHash
    });

    // Add to leaderboard with unique key (sessionId + timestamp to prevent overwrites)
    const uniqueKey = `${submission.sessionId}_${timestamp}`;
    leaderboard.set(uniqueKey, scoreEntry);
    
    // Clean leaderboard to keep only top scores
    if (leaderboard.size > 100) {
      const sortedScores = Array.from(leaderboard.entries())
        .sort(([,a], [,b]) => b.score - a.score)
        .slice(0, 100);
      
      leaderboard.clear();
      sortedScores.forEach(([key, value]) => leaderboard.set(key, value));
    }

    console.log(`Score submitted: ${submission.finalScore} (verified: ${scoreEntry.verified})`);

    return NextResponse.json({ 
      success: true,
      verified: scoreEntry.verified,
      rank: calculateRank(submission.finalScore)
    });
    
  } catch (error) {
    console.error('Score submission error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function validateGameplay(submission: ScoreSubmission): { valid: boolean; reason?: string } {
  // Basic sanity checks only - no more strict validations
  if (submission.finalScore < 0) {
    return { valid: false, reason: 'Negative score' };
  }
  
  // Very lenient time limits
  if (submission.gameplayDuration < 4000) { // Less than 4 seconds
    return { valid: false, reason: 'Game too short' };
  }
  
  if (submission.gameplayDuration > 3600000) { // More than 1 hour
    return { valid: false, reason: 'Game too long' };
  }
  
  // Remove all strict validations:
  // - No score per second limit (let players score high!)
  // - No event count limit (let players have many events!)
  // - No debug logging spam
  
  return { valid: true };
}

function generateServerHash(submission: ScoreSubmission): string {
  // Create a complex hash based on score digits and game data
  const scoreString = submission.finalScore.toString().padStart(8, '0'); // 8 digits
  const sessionParts = submission.sessionId.split('');
  const timeParts = submission.gameplayDuration.toString();
  
  // Mix score digits with session and time data
  let complexString = '';
  for (let i = 0; i < scoreString.length; i++) {
    complexString += scoreString[i];
    if (sessionParts[i % sessionParts.length]) {
      complexString += sessionParts[i % sessionParts.length];
    }
    if (timeParts[i % timeParts.length]) {
      complexString += timeParts[i % timeParts.length];
    }
  }
  
  // Add server secret and create multiple hashes
  const baseHash = crypto.createHash('sha256')
    .update(complexString + SERVER_SECRET + submission.sessionId)
    .digest('hex');
  
  const scoreHash = crypto.createHash('md5')
    .update(submission.finalScore.toString() + SERVER_SECRET)
    .digest('hex');
    
  const sessionHash = crypto.createHash('sha1')
    .update(submission.sessionId + SERVER_SECRET + submission.gameplayDuration)
    .digest('hex');
  
  // Combine all hashes into a unique server signature
  return crypto.createHash('sha256')
    .update(baseHash + scoreHash + sessionHash + SERVER_SECRET)
    .digest('hex').slice(0, 32);
}

// Generate score-specific verification token (only server can create/validate)
function generateScoreToken(score: number, sessionId: string, timestamp: number): string {
  const scoreDigits = score.toString().padStart(8, '0');
  const alphabetMap = ['a','b','c','d','e','f','g','h','i','j']; // 0-9 -> a-j
  
  let alphabeticScore = '';
  for (let digit of scoreDigits) {
    alphabeticScore += alphabetMap[parseInt(digit)];
    // Add random letters between digits
    alphabeticScore += String.fromCharCode(97 + Math.floor(Math.random() * 26));
  }
  
  // Mix with session and timestamp
  const mixedData = alphabeticScore + sessionId.slice(0,4) + timestamp.toString().slice(-4);
  
  return crypto.createHash('sha256')
    .update(mixedData + SERVER_SECRET)
    .digest('hex').slice(0, 24);
}

function validateClientHash(clientHash: string, serverHash: string): boolean {
  // In production, use proper HMAC comparison
  return clientHash.length > 16; // Basic validation
}

function calculateRank(score: number): number {
  const scores = Array.from(leaderboard.values())
    .map(entry => entry.score)
    .sort((a, b) => b - a);
  
  return scores.findIndex(s => score >= s) + 1;
}

// Get leaderboard endpoint
export async function GET() {
  const topScores = Array.from(leaderboard.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((entry, index) => ({
      rank: index + 1,
      score: entry.score,
      timestamp: entry.timestamp,
      verified: entry.verified
    }));

  return NextResponse.json({ leaderboard: topScores });
}

// Cleanup old sessions and IP records (run periodically)
setInterval(() => {
  const now = Date.now();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  
  // Clean old submitted sessions
  for (const [sessionId, sessionData] of submittedSessions.entries()) {
    if (now - sessionData.submittedAt > maxAge) {
      submittedSessions.delete(sessionId);
    }
  }
  
  // Clean old IP records
  for (const [ip, ipData] of ipSubmissions.entries()) {
    if (now > ipData.resetTime + maxAge) {
      ipSubmissions.delete(ip);
    }
  }
  
  console.log(`Cleanup completed: ${submittedSessions.size} sessions, ${ipSubmissions.size} IPs tracked`);
}, 3600000); // Clean every hour
