export type TrainingSession = {
  completedAt: string
  correct: number
  total: number
}

export type LocalProfile = {
  lightMode: boolean
  sessions: TrainingSession[]
}

const PROFILE_KEY = 'cyberguard-ai.profile.v1'
const MAX_SESSIONS = 100

export function readLocalProfile(): LocalProfile {
  try {
    const stored = localStorage.getItem(PROFILE_KEY)
    if (!stored) return { lightMode: false, sessions: [] }

    const value: unknown = JSON.parse(stored)
    if (!value || typeof value !== 'object') return { lightMode: false, sessions: [] }

    const candidate = value as Partial<LocalProfile>
    const sessions = Array.isArray(candidate.sessions)
      ? candidate.sessions.filter((session): session is TrainingSession =>
        Boolean(session)
        && typeof session.completedAt === 'string'
        && Number.isInteger(session.correct)
        && Number.isInteger(session.total)
        && session.correct >= 0
        && session.total > 0
        && session.correct <= session.total,
      ).slice(0, MAX_SESSIONS)
      : []

    return { lightMode: candidate.lightMode === true, sessions }
  } catch {
    return { lightMode: false, sessions: [] }
  }
}

export function writeLocalProfile(profile: LocalProfile): boolean {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({
      lightMode: profile.lightMode,
      sessions: profile.sessions.slice(0, MAX_SESSIONS),
    }))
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
    preferences: { lightMode: profile.lightMode },
    trainingSessions: profile.sessions,
  }
}