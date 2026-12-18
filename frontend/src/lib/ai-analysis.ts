import type { PasswordEstimate } from './password-analyzer'
import type { MessageAnalysis, RiskLevel } from './security'
import type { WebsiteAiAnalysis } from './url-analyzer'

export type LocalAiReview = WebsiteAiAnalysis

function createReview(subject: string, level: RiskLevel, observations: string[], nextAction: string): LocalAiReview {
  const distinctObservations = [...new Set(observations)]
  if (level === 'High' || level === 'Critical') {
    return {
      verdict: 'Likely suspicious',
      confidence: distinctObservations.length >= 3 ? 'High' : 'Medium',
      summary: `${subject} has multiple warning indicators. Treat the result cautiously; this local assessment cannot confirm whether it is malicious.`,
      observations: distinctObservations.length ? distinctObservations.slice(0, 5) : ['The local risk score is elevated.'],
      nextAction,
    }
  }
  if (level === 'Medium') {
    return {
      verdict: 'Needs closer review',
      confidence: distinctObservations.length >= 2 ? 'Medium' : 'Low',
      summary: `${subject} has some warning indicators, but the available information is not enough to confirm the risk.`,
      observations: distinctObservations.length ? distinctObservations.slice(0, 5) : ['The local risk score is moderate.'],
      nextAction,
    }
  }
  return {
    verdict: 'No clear suspicious signals',
    confidence: 'Low',
    summary: `No strong warning patterns were found for ${subject}. A low score is not proof of safety.`,
    observations: distinctObservations.length ? distinctObservations.slice(0, 5) : ['No configured warning patterns matched.'],
    nextAction,
  }
}

export function analyzeMessageWithAi(analysis: MessageAnalysis): LocalAiReview {
  return createReview(
    'This message',
    analysis.level,
    analysis.findings.map((finding) => `${finding.title}: ${finding.detail}`),
    analysis.recommendation,
  )
}

export function analyzePasswordWithAi(estimate: PasswordEstimate): LocalAiReview {
  const level: RiskLevel = estimate.entropy < 28
    ? 'High'
    : estimate.signals.length > 0 || estimate.entropy < 45 ? 'Medium' : 'Low'
  return createReview(
    'This password estimate',
    level,
    [
      ...estimate.signals,
      `Estimated entropy: ${estimate.entropy} bits`,
      `Observed character diversity: ${estimate.shannon.toFixed(2)} bits per character`,
    ],
    'Use a long, unique passphrase generated and stored in a reputable password manager. Do not reuse passwords.',
  )
}

export function analyzeCallWithAi(level: RiskLevel, signals: string[]): LocalAiReview {
  return createReview(
    'The selected call claims and transcript patterns',
    level,
    signals,
    level === 'High' || level === 'Critical'
      ? 'End the call. Do not transfer money or share codes; verify independently using an official number.'
      : 'Pause and verify the caller through a separate trusted channel before acting.',
  )
}

export function analyzePermissionsWithAi(
  summary: { level: RiskLevel; hasSensitivePair: boolean; hasInstallChain: boolean; hasOverlayChain: boolean },
  permissions: Array<{ label: string; purpose: string }>,
): LocalAiReview {
  const observations = permissions.map((permission) => `${permission.label}: ${permission.purpose}`)
  if (summary.hasSensitivePair) observations.push('Accessibility combined with SMS or notification access can expose codes and enable actions.')
  if (summary.hasInstallChain) observations.push('Unknown-app installation combined with Accessibility can increase the impact of an untrusted app.')
  if (summary.hasOverlayChain) observations.push('Unknown-app installation combined with screen overlays can support deceptive screens.')
  return createReview(
    'This user-selected app permission profile',
    summary.level,
    observations,
    'Check whether every permission is essential to the app’s core purpose. Verify the developer and deny unrelated access.',
  )
}
