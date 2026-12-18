export type UrlSignal = {
  id: string
  title: string
  detail: string
  weight: number
}

export type UrlAnalysis = {
  input: string
  normalizedUrl: string | null
  hostname: string | null
  score: number
  level: 'Low' | 'Medium' | 'High' | 'Critical'
  signals: UrlSignal[]
}

export type WebsiteAiAnalysis = {
  verdict: 'Likely suspicious' | 'Needs closer review' | 'No clear suspicious signals'
  confidence: 'Low' | 'Medium' | 'High'
  summary: string
  observations: string[]
  nextAction: string
}

export const MAX_URL_LENGTH = 4096

const BRANDS = [
  'sbi', 'hdfc', 'icici', 'axis', 'kotak', 'npci', 'upi', 'uidai',
  'indiapost', 'paytm', 'phonepe', 'gpay', 'irctc', 'epfo', 'incometax',
  'google', 'amazon', 'flipkart', 'apple', 'microsoft', 'paypal',
]
const TRUSTED_BRAND_DOMAINS: Record<string, string[]> = {
  sbi: ['sbi.co.in', 'onlinesbi.sbi'],
  hdfc: ['hdfcbank.com'],
  icici: ['icicibank.com'],
  axis: ['axisbank.com'],
  kotak: ['kotak.com'],
  npci: ['npci.org.in'],
  uidai: ['uidai.gov.in'],
  indiapost: ['indiapost.gov.in'],
  paytm: ['paytm.com'],
  phonepe: ['phonepe.com'],
  gpay: ['google.com'],
  google: ['google.com', 'google.co.in'],
  amazon: ['amazon.com', 'amazon.in', 'amazon.co.in'],
  flipkart: ['flipkart.com'],
  apple: ['apple.com'],
  microsoft: ['microsoft.com'],
  paypal: ['paypal.com'],
  irctc: ['irctc.co.in'],
  epfo: ['epfindia.gov.in'],
  incometax: ['incometax.gov.in'],
}
const BRAND_LURE_WORDS = '(?:login|secure|verify|account|bank|update|support|online|offers)'
const SUSPICIOUS_TLDS = new Set(['xyz', 'top', 'click', 'icu', 'tk', 'gq', 'ml', 'cf', 'work'])
const PHISHING_TOKENS = [
  'kyc-update', 'update-kyc', 'kyc-verification', 'verify-pan', 'pan-update',
  'aadhaar-update', 'refund-claim', 'claim-refund', 'upi-refund', 'account-block',
  'account-suspended', 'verify-account', 'account-verification',
]
const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'rb.gy', 'cutt.ly'])
const LOOKALIKE_MAP: Record<string, string> = {
  'а': 'a', 'ɑ': 'a', 'α': 'a', 'с': 'c', 'ԁ': 'd', 'е': 'e', 'ε': 'e', 'ҽ': 'e',
  'һ': 'h', 'і': 'i', 'ј': 'j', 'к': 'k', 'ӏ': 'l', 'ո': 'n',
  'о': 'o', 'ο': 'o', 'р': 'p', 'ρ': 'p', 'ԛ': 'q', 'ѕ': 's', 'т': 't', 'υ': 'u',
  'ν': 'v', 'х': 'x', 'χ': 'x', 'у': 'y', 'з': 'z', 'Α': 'a', 'Β': 'b',
  'Ε': 'e', 'Ζ': 'z', 'Η': 'h', 'Ι': 'i', 'Κ': 'k', 'Μ': 'm',
  'Ν': 'n', 'Ο': 'o', 'Ρ': 'p', 'Τ': 't', 'Υ': 'y', 'Χ': 'x',
}

function levenshtein(left: string, right: string): number {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index)
  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = row[0]
    row[0] = i
    for (let j = 1; j <= right.length; j += 1) {
      const previous = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (left[i - 1] === right[j - 1] ? 0 : 1))
      diagonal = previous
    }
  }
  return row[right.length]
}

function jaroWinkler(left: string, right: string): number {
  if (left === right) return 1
  const range = Math.max(0, Math.floor(Math.max(left.length, right.length) / 2) - 1)
  const leftMatches = Array(left.length).fill(false) as boolean[]
  const rightMatches = Array(right.length).fill(false) as boolean[]
  let matches = 0
  for (let i = 0; i < left.length; i += 1) {
    for (let j = Math.max(0, i - range); j <= Math.min(i + range, right.length - 1); j += 1) {
      if (rightMatches[j] || left[i] !== right[j]) continue
      leftMatches[i] = true
      rightMatches[j] = true
      matches += 1
      break
    }
  }
  if (!matches) return 0
  let transpositions = 0
  let rightIndex = 0
  for (let i = 0; i < left.length; i += 1) {
    if (!leftMatches[i]) continue
    while (!rightMatches[rightIndex]) rightIndex += 1
    if (left[i] !== right[rightIndex]) transpositions += 1
    rightIndex += 1
  }
  const m = matches
  const jaro = (m / left.length + m / right.length + (m - transpositions / 2) / m) / 3
  let prefix = 0
  while (prefix < Math.min(4, left.length, right.length) && left[prefix] === right[prefix]) prefix += 1
  return jaro + prefix * 0.1 * (1 - jaro)
}

function shannonEntropy(value: string): number {
  if (!value.length) return 0
  const counts = new Map<string, number>()
  for (const character of value) counts.set(character, (counts.get(character) ?? 0) + 1)
  let entropy = 0
  for (const count of counts.values()) {
    const probability = count / value.length
    entropy -= probability * Math.log2(probability)
  }
  return entropy
}

function addSignal(signals: UrlSignal[], signal: UrlSignal): void {
  if (!signals.some((item) => item.id === signal.id)) signals.push(signal)
}

function getRawHostname(raw: string): string {
  const withoutScheme = raw.replace(/^[a-z][a-z\d+.-]*:\/\//i, '')
  const authority = withoutScheme.split(/[/?#]/, 1)[0] ?? ''
  const hostAndPort = authority.slice(authority.lastIndexOf('@') + 1)
  if (hostAndPort.startsWith('[')) return hostAndPort.slice(1, hostAndPort.indexOf(']'))
  return hostAndPort.replace(/:\d+$/, '').toLowerCase()
}

function isTrustedBrandDomain(hostname: string, brand: string): boolean {
  const normalizedHostname = hostname.replace(/\.$/, '')
  return (TRUSTED_BRAND_DOMAINS[brand] ?? []).some((domain) =>
    normalizedHostname === domain || normalizedHostname.endsWith(`.${domain}`),
  )
}

function resemblesBrand(label: string, brand: string): boolean {
  const normalized = label.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^a-z0-9]/g, '')
  const withoutLureWord = normalized.replace(new RegExp(`^(?:${BRAND_LURE_WORDS})|(?:${BRAND_LURE_WORDS})$`, 'g'), '')
  if (normalized === brand || withoutLureWord === brand) return true
  const distance = levenshtein(normalized, brand)
  return (distance === 1 && Math.min(normalized.length, brand.length) >= 4)
    || (jaroWinkler(normalized, brand) >= 0.88 && distance <= 2)
}

function decodeRepeatedly(value: string): string {
  let decoded = value
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const next = decodeURIComponent(decoded)
      if (next === decoded) break
      decoded = next
    } catch {
      break
    }
  }
  return decoded
}

export function analyzeUrl(input: string): UrlAnalysis {
  if (input.length > MAX_URL_LENGTH) {
    return {
      input: input.slice(0, MAX_URL_LENGTH), normalizedUrl: null, hostname: null, score: 0,
      level: 'Low', signals: [{ id: 'invalid', title: 'URL is too long', detail: `Enter a URL no longer than ${MAX_URL_LENGTH} characters.`, weight: 0 }],
    }
  }
  const raw = input.trim()
  let parsed: URL | null = null
  try {
    parsed = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`)
    if (!['http:', 'https:'].includes(parsed.protocol)) parsed = null
  } catch {
    parsed = null
  }

  const signals: UrlSignal[] = []
  if (!parsed) {
    return {
      input: raw, normalizedUrl: null, hostname: null, score: 0,
      level: 'Low', signals: [{ id: 'invalid', title: 'URL could not be parsed', detail: 'Enter a complete web address with a valid hostname.', weight: 0 }],
    }
  }

  const hostname = parsed.hostname.toLowerCase()
  const rawHostname = getRawHostname(raw)
  const hasNonAsciiHost = /[^\x20-\x7e]/u.test(rawHostname)
  const hasGreekOrCyrillic = /[\u0370-\u03ff\u0400-\u052f]/u.test(rawHostname)
  const hasLatin = /[a-z]/i.test(rawHostname)
  if (hostname.includes('xn--') || hasNonAsciiHost) {
    addSignal(signals, { id: 'idn', title: 'Internationalized or punycode hostname', detail: 'This address uses encoded or non-Latin characters. Inspect the registered domain carefully; visual similarity does not establish ownership.', weight: 2.3 })
  }
  if (hasGreekOrCyrillic && hasLatin) {
    addSignal(signals, { id: 'mixed-script', title: 'Possible mixed-script look-alike', detail: 'Some hostname characters resemble Latin letters but come from another writing system.', weight: 2.6 })
  }

  const hostParts = hostname.split('.')
  const rawHostParts = rawHostname.split('.')
  const brandMatch = BRANDS.find((brand) => {
    if (isTrustedBrandDomain(hostname, brand)) return false
    const labels = [...hostParts, ...rawHostParts.map((label) =>
      Array.from(label, (character) => LOOKALIKE_MAP[character] ?? character).join('').toLowerCase(),
    )]
    return labels.some((label) => label.length >= 3 && resemblesBrand(label, brand))
  })
  if (brandMatch) {
    addSignal(signals, { id: 'brand-typo', title: 'Possible brand typosquatting', detail: `A hostname label matches or resembles “${brandMatch}”, but the domain is not in the built-in official-domain list. Visit the organization through a known address instead.`, weight: 2.1 })
  }

  const tld = hostParts[hostParts.length - 1] ?? ''
  if (SUSPICIOUS_TLDS.has(tld)) {
    addSignal(signals, { id: 'tld', title: 'Higher-abuse top-level domain', detail: `The .${tld} suffix is frequently used in low-cost registrations. A TLD alone is not proof of malicious activity.`, weight: 1.25 })
  }
  if (parsed.username || parsed.password || /(?:^|\/\/)[^/?#]*@/.test(raw)) {
    addSignal(signals, { id: 'userinfo', title: 'URL contains user-info or @ character', detail: 'Text before an @ may disguise the actual destination hostname. Do not rely on the displayed brand-like text.', weight: 2.2 })
  }
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.includes(':')) {
    addSignal(signals, { id: 'ip-host', title: 'Address uses a raw IP host', detail: 'A raw IP address instead of an organization hostname makes ownership harder to verify.', weight: 1.45 })
  }
  if (hostParts.length >= 5) {
    addSignal(signals, { id: 'subdomains', title: 'Unusually many subdomains', detail: 'Multiple nested labels can make the actual registered domain harder to notice.', weight: 1.1 })
  }
  if ((hostname.match(/-/g) ?? []).length >= 3) {
    addSignal(signals, { id: 'hyphens', title: 'Many hyphens in hostname', detail: 'The hostname contains several hyphens, a pattern sometimes used to imitate legitimate brand domains.', weight: 0.9 })
  }

  const decodedPathAndSearch = decodeRepeatedly(`${parsed.pathname}${parsed.search}`)
  const normalizedText = `${hostname}${decodedPathAndSearch}`.toLowerCase()
  const pathMatches = PHISHING_TOKENS.filter((token) => normalizedText.includes(token))
  if (pathMatches.length) {
    addSignal(signals, { id: 'path-token', title: 'Credential or payment lure in URL path', detail: `Matched path wording: ${pathMatches.join(', ')}. These are common lures; confirm requests through the official app or website.`, weight: 1.6 })
  }
  if (SHORTENERS.has(hostname)) {
    addSignal(signals, { id: 'shortener', title: 'Shortened URL hides its destination', detail: 'The final destination is not visible in this address. Do not open an unexpected shortened link.', weight: 1.45 })
  }
  const entropy = shannonEntropy(parsed.pathname + parsed.search)
  if ((parsed.pathname + parsed.search).length > 32 && entropy > 4.1) {
    addSignal(signals, { id: 'entropy', title: 'High-entropy path or query', detail: 'The path or query has unusually varied characters, which can occur in tracking, encoded data, or generated phishing links.', weight: 0.9 })
  }
  if (parsed.protocol !== 'https:') {
    addSignal(signals, { id: 'http', title: 'Connection does not use HTTPS', detail: 'The address uses plain HTTP. HTTPS is important for transport security, but HTTPS alone would not prove legitimacy.', weight: 0.65 })
  }

  const weightedScore = signals.reduce((sum, signal) => sum + signal.weight, 0)
  const score = Math.round((1 / (1 + Math.exp(-(weightedScore - 2.25)))) * 100)
  const level = score >= 80 ? 'Critical' : score >= 60 ? 'High' : score >= 35 ? 'Medium' : 'Low'
  return {
    input: raw,
    normalizedUrl: parsed.href,
    hostname,
    score,
    level,
    signals,
  }
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/(?:https?:\/\/|www\.)[^\s<>"'`]+/gi) ?? []
  return [...new Set(matches.map((item) => item.replace(/[),.!?;:]+$/, '')))]
}

export function analyzeWebsiteWithAi(analysis: UrlAnalysis): WebsiteAiAnalysis | null {
  if (!analysis.normalizedUrl) return null

  const meaningfulSignals = analysis.signals.filter((signal) => signal.weight > 0)
  const observations = meaningfulSignals.map((signal) => signal.detail)

  if (analysis.level === 'Critical' || analysis.level === 'High') {
    return {
      verdict: 'Likely suspicious',
      confidence: meaningfulSignals.length >= 3 ? 'High' : 'Medium',
      summary: `The address ${analysis.hostname ?? 'provided'} combines several warning patterns. It should be treated cautiously and not used to sign in or make a payment.`,
      observations: observations.length ? observations.slice(0, 4) : ['The automated risk score is elevated even though no individual warning was available.'],
      nextAction: 'Do not enter credentials or payment details. Open the organization from a saved bookmark or its official app.',
    }
  }

  if (analysis.level === 'Medium') {
    return {
      verdict: 'Needs closer review',
      confidence: meaningfulSignals.length >= 2 ? 'Medium' : 'Low',
      summary: `The address ${analysis.hostname ?? 'provided'} has mixed or limited warning indicators. It is not possible to confirm legitimacy from the URL alone.`,
      observations: observations.length ? observations.slice(0, 4) : ['No strong pattern was detected, but the risk score is not zero.'],
      nextAction: 'Verify the domain independently, then inspect the HTTPS lock and page before sharing sensitive information.',
    }
  }

  return {
    verdict: 'No clear suspicious signals',
    confidence: 'Low',
    summary: `No configured warning pattern was found for ${analysis.hostname ?? 'this address'}. This is a pattern check, not a guarantee that the website is safe.`,
    observations: ['The address matched no built-in brand, host, suffix, or URL-path warning pattern.'],
    nextAction: 'Continue normally only after confirming the address belongs to the organization you expect.',
  }
}
