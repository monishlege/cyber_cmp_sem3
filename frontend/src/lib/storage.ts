export type TrainingSession = {
  completedAt: string
  correct: number
  total: number
}

export type LocalProfile = {
  sessions: TrainingSession[]
}

const PROFILE_KEY = 'cyberguard-ai.profile.v1'
const MAX_SESSIONS = 100

function sanitizeTrainingSession(value: unknown): TrainingSession | null {
  if (!value || typeof value !== 'object') return null
  const session = value as Partial<TrainingSession>
  if (!(typeof session.completedAt === 'string'
    && Number.isFinite(Date.parse(session.completedAt))
    && typeof session.correct === 'number'
    && typeof session.total === 'number'
    && Number.isInteger(session.correct)
    && Number.isInteger(session.total)
    && session.correct >= 0
    && session.total > 0
    && session.correct <= session.total)) return null
  return { completedAt: session.completedAt, correct: session.correct, total: session.total }
}

function validTrainingSessions(sessions: unknown[]): TrainingSession[] {
  return sessions.flatMap((session) => {
    const sanitized = sanitizeTrainingSession(session)
    return sanitized ? [sanitized] : []
  }).slice(0, MAX_SESSIONS)
}

export function readLocalProfile(): LocalProfile {
  try {
    const stored = localStorage.getItem(PROFILE_KEY)
    if (!stored) return { sessions: [] }

    const value: unknown = JSON.parse(stored)
    if (!value || typeof value !== 'object') return { sessions: [] }

    const candidate = value as Partial<LocalProfile>
    const sessions = Array.isArray(candidate.sessions)
      ? validTrainingSessions(candidate.sessions)
      : []

    return { sessions }
  } catch {
    return { sessions: [] }
  }
}

export function writeLocalProfile(profile: LocalProfile): boolean {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({
      sessions: validTrainingSessions(profile.sessions),
    }))
    return true
  } catch {
    return false
  }
}

export function clearLocalProfile(): boolean {
  try {
    localStorage.removeItem(PROFILE_KEY)
    return true
  } catch {
    return false
  }
}

export function exportLocalProfile(profile: LocalProfile) {
  return {
    app: 'CyberGuard AI',
    exportedAt: new Date().toISOString(),
    storage: 'local-only',
    note: 'Training summaries only. Message contents and analysis text are never stored.',
    trainingSessions: validTrainingSessions(profile.sessions),
  }
}

export function exportTrainingCsv(profile: LocalProfile): string {
  const quote = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`
  const rows = [
    ['completedAt', 'correct', 'total', 'accuracyPercent'],
    ...validTrainingSessions(profile.sessions).map((session) => [
      session.completedAt,
      session.correct,
      session.total,
      Math.round((session.correct / session.total) * 100),
    ]),
  ]
  return `${rows.map((row) => row.map(quote).join(',')).join('\r\n')}\r\n`
}