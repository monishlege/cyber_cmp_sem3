import { analyzeUrl, extractUrls } from './url-analyzer'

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
  urls: ReturnType<typeof analyzeUrl>[]
  recommendation: string
}

export const MAX_MESSAGE_LENGTH = 20000

export function riskLevel(score: number): RiskLevel {
  if (score >= 76) return 'Critical'
  if (score >= 51) return 'High'
  if (score >= 26) return 'Medium'
  return 'Low'
}

export function analyzeMessage(input: string): MessageAnalysis {
  if (input.length > MAX_MESSAGE_LENGTH) {
    throw new RangeError(`Message input exceeds the ${MAX_MESSAGE_LENGTH}-character limit.`)
  }
  const text = input.trim()
  const lower = text.toLowerCase()
  const findings: Finding[] = []
  const urls = extractUrls(text).map(analyzeUrl)
  if (!text) return { score: 0, level: 'Low', findings, urls, recommendation: 'Add a message to begin a local analysis.' }

  const urgency = [
    'immediately', 'arrest warrant', 'account suspended', 'final notice', 'act now', 'within 24 hours', 'urgent action',
    'kyc band', 'khata block', 'account band', 'digital arrest', 'number disconnect',
    'turant', 'abhi karo', 'khata band', 'khaata band', 'kyc update', 'jaldi karo',
    'ಇಂದೇ', 'ಖಾತೆ ನಿರ್ಬಂಧ', 'கணக்கு முடக்கம்', 'ఖాతా బ్లాక్', 'অ্যাকাউন্ট বন্ধ',
    'खाते बंद', 'ખાતું બંધ', 'അക്കൗണ്ട് ബ്ലോക്ക്', 'ਖਾਤਾ ਬੰਦ', 'اکاؤنٹ بند',
    'খাতা ব্লক', 'ଖାତା ବନ୍ଦ', 'ఖాతా నిలిపివేత',
  ]
  const matchedUrgency = urgency.filter((term) => lower.includes(term))
  if (matchedUrgency.length) findings.push({ title: 'Pressure and urgency', detail: `Matched wording: ${matchedUrgency.map((term) => `“${term}”`).join(', ')}. Scammers use time pressure to short-circuit verification.`, points: Math.min(30, 15 + matchedUrgency.length * 5) })

  const fromLine = text.match(/from:\s*(?:"?([^"<\n]+?)"?\s*)?<([^>\s]+)>/i)
  if (fromLine) {
    const display = (fromLine[1] ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
    const domain = (fromLine[2].split('@')[1] ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
    const brands = ['bank', 'support', 'security', 'delivery', 'customs', 'government', 'microsoft', 'apple', 'amazon']
    const claimedBrand = brands.find((brand) => display.includes(brand))
    if (claimedBrand && !domain.includes(claimedBrand)) findings.push({ title: 'Display name and sender domain differ', detail: `The display name suggests “${claimedBrand}”, but the sender domain is ${fromLine[2].split('@')[1]}. Verify through the organization's official site.`, points: 25 })
  }
  const authorityTerms = ['cbi', 'trai', 'rbi', 'police', 'customs', 'cyber cell', 'income tax', 'enforcement directorate', 'ನೀವು ಪೊಲೀಸ್', 'காவல் துறை', 'पुलिस', 'पोलीस', 'পুলিশ', 'پولیس']
  const authorityMatches = authorityTerms.filter((term) => lower.includes(term))
  if (authorityMatches.length) findings.push({ title: 'Authority impersonation language', detail: `References ${authorityMatches.map((term) => `“${term}”`).join(', ')}. A name or logo in a message does not verify who sent it.`, points: 16 })

  const secretTerms = ['otp', 'one-time password', 'upi pin', 'upi-pin', 'cvv', 'share your pin', 'send the code', 'enter your pin', 'password batao', 'otp bhejo', 'pin kodi', 'otp சொல்லுங்கள்', 'ఓటీపీ చెప్పండి', 'ओटीपी बताएं', 'ઓટીપી આપો', 'otp പങ്കിടൂ']
  const matchedSecrets = secretTerms.filter((term) => lower.includes(term))
  if (matchedSecrets.length) findings.push({ title: 'Requests a secret authentication code', detail: `Matched wording: ${matchedSecrets.map((term) => `“${term}”`).join(', ')}. Never disclose an OTP, UPI PIN, CVV, or password to a caller or message sender.`, points: 28 })

  const paymentTerms = ['gift card', 'wire transfer', 'upi', 'crypto', 'cryptocurrency', 'payment app', 'safe account', 'upi pin enter', 'gift voucher', 'secure account']
  const matchedPayment = paymentTerms.filter((term) => lower.includes(term))
  if (matchedPayment.length) findings.push({ title: 'Unusual or hard-to-reverse payment request', detail: `Matched wording: ${matchedPayment.map((term) => `“${term}”`).join(', ')}. Do not transfer funds based on an unsolicited demand.`, points: 20 })

  const riskyUrls = urls.filter((url) => url.score >= 35)
  if (riskyUrls.length) findings.push({ title: 'Suspicious URL indicators', detail: `${riskyUrls.length} of ${urls.length} extracted link${urls.length === 1 ? '' : 's'} matched URL risk patterns. Do not open unexpected links.`, points: Math.min(30, 12 + riskyUrls.length * 6) })
  else if (urls.length) findings.push({ title: 'Link needs independent review', detail: `${urls.length} link${urls.length === 1 ? '' : 's'} found. Check the exact domain before opening; HTTPS alone does not prove legitimacy.`, points: 10 })

  const score = Math.min(100, findings.reduce((total, finding) => total + finding.points, 0))
  const level = riskLevel(score)
  const recommendation = score >= 51
    ? 'Do not reply, open links, or send money. Verify through a separate, trusted channel and report the message.'
    : score >= 26
      ? 'Pause before acting. Independently verify the sender and destination using a known official contact.'
      : 'No strong rule matches found. This is not proof of safety; verify unexpected requests independently.'
  return { score, level, findings, urls, recommendation }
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
  { id: 'overlay', label: 'Display over other apps', purpose: 'Can place deceptive screens over trusted apps and capture taps.', risk: 28 },
]

export function permissionRisk(selected: string[]) {
  const uniqueSelected = [...new Set(selected)]
  let score = Math.min(100, uniqueSelected.reduce((total, id) => total + (appPermissions.find((permission) => permission.id === id)?.risk ?? 0), 0))
  const hasSensitivePair = uniqueSelected.includes('accessibility') && (uniqueSelected.includes('sms') || uniqueSelected.includes('notifications'))
  const hasInstallChain = uniqueSelected.includes('install') && uniqueSelected.includes('accessibility')
  const hasOverlayChain = uniqueSelected.includes('install') && uniqueSelected.includes('overlay')
  if (hasSensitivePair) score = Math.min(100, score + 20)
  if (hasInstallChain) score = Math.min(100, score + 15)
  if (hasOverlayChain) score = Math.min(100, score + 15)
  return { score, level: riskLevel(score), hasSensitivePair, hasInstallChain, hasOverlayChain }
}