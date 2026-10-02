export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical'

export type Finding = {
  title: string
  detail: string
  points: number
}

export type MessageAnalysis = {
  score: number
  level: RiskLevel
  findings: Finding[]
  recommendation: string
}

export function riskLevel(score: number): RiskLevel {
  if (score >= 76) return 'Critical'
  if (score >= 51) return 'High'
  if (score >= 26) return 'Medium'
  return 'Low'
}

export function analyzeMessage(input: string): MessageAnalysis {
  const text = input.trim()
  const findings: Finding[] = []
  if (!text) return { score: 0, level: 'Low', findings, recommendation: 'Add a message to begin a local analysis.' }

  const urgency = ['immediately', 'arrest warrant', 'account suspended', 'final notice', 'act now', 'within 24 hours', 'urgent action']
  const matchedUrgency = urgency.filter((term) => text.toLowerCase().includes(term))
  if (matchedUrgency.length) findings.push({ title: 'Pressure and urgency', detail: `Matched: ${matchedUrgency.map((term) => `“${term}”`).join(', ')}. Scammers use time pressure to short-circuit verification.`, points: Math.min(30, 15 + matchedUrgency.length * 5) })

  const urls = text.match(/https?:\/\/[^\s<>"']+/gi) ?? []
  const shortener = /(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|rb\.gy|cutt\.ly)\b/i
  if (urls.some((url) => shortener.test(url))) findings.push({ title: 'Link hides its destination', detail: 'A URL shortener obscures the real domain. Do not open it; navigate to the service using a known address.', points: 25 })
  else if (urls.length) findings.push({ title: 'Link needs independent review', detail: `${urls.length} link${urls.length === 1 ? '' : 's'} found. Check the exact domain before opening; HTTPS alone does not prove legitimacy.`, points: 10 })

  const fromLine = text.match(/from:\s*(?:"?([^"<\n]+?)"?\s*)?<([^>\s]+)>/i)
  if (fromLine) {
    const display = (fromLine[1] ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
    const domain = (fromLine[2].split('@')[1] ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
    const brands = ['bank', 'support', 'security', 'delivery', 'customs', 'government', 'microsoft', 'apple', 'amazon']
    const claimedBrand = brands.find((brand) => display.includes(brand))
    if (claimedBrand && !domain.includes(claimedBrand)) findings.push({ title: 'Display name and sender domain differ', detail: `The display name suggests “${claimedBrand}”, but the sender domain is ${fromLine[2].split('@')[1]}. Verify through the organization's official site.`, points: 25 })
  }
  if (/xn--|[\u0400-\u04ff\u0370-\u03ff]/i.test(text)) findings.push({ title: 'Possible look-alike characters', detail: 'Punycode or non-Latin characters can make a spoofed domain resemble a familiar one. Inspect the registered domain carefully.', points: 20 })
  if (/\b(?:gift card|wire transfer|upi|crypto(?:currency)?|payment app)\b/i.test(text)) findings.push({ title: 'Unusual payment request', detail: 'Gift cards, crypto, and urgent transfers are hard to reverse and are not standard ways to settle official fines.', points: 20 })

  const score = Math.min(100, findings.reduce((total, finding) => total + finding.points, 0))
  const level = riskLevel(score)
  const recommendation = score >= 51
    ? 'Do not reply, open links, or send money. Verify through a separate, trusted channel and report the message.'
    : score >= 26
      ? 'Pause before acting. Independently verify the sender and destination using a known official contact.'
      : 'No strong rule matches found. This is not proof of safety; verify unexpected requests independently.'
  return { score, level, findings, recommendation }
}

export type Permission = { id: string; label: string; purpose: string; risk: number }

export const appPermissions: Permission[] = [
  { id: 'camera', label: 'Camera', purpose: 'Capture photos or video when the app feature needs it.', risk: 8 },
  { id: 'location', label: 'Location', purpose: 'Used for maps or location-aware features.', risk: 12 },
  { id: 'contacts', label: 'Contacts', purpose: 'Can expose your address book and social graph.', risk: 22 },
  { id: 'sms', label: 'Read SMS', purpose: 'Can expose one-time codes and private messages.', risk: 35 },
  { id: 'accessibility', label: 'Accessibility service', purpose: 'Can observe screens and automate taps across other apps.', risk: 38 },
  { id: 'notifications', label: 'Notification access', purpose: 'May reveal message previews and authentication alerts.', risk: 22 },
  { id: 'install', label: 'Install unknown apps', purpose: 'Can enable additional software to be installed outside a trusted store.', risk: 30 },
]

export function permissionRisk(selected: string[]) {
  let score = Math.min(100, selected.reduce((total, id) => total + (appPermissions.find((permission) => permission.id === id)?.risk ?? 0), 0))
  const hasSensitivePair = selected.includes('accessibility') && (selected.includes('sms') || selected.includes('notifications'))
  const hasInstallChain = selected.includes('install') && selected.includes('accessibility')
  if (hasSensitivePair) score = Math.min(100, score + 20)
  if (hasInstallChain) score = Math.min(100, score + 15)
  return { score, level: riskLevel(score), hasSensitivePair, hasInstallChain }
}