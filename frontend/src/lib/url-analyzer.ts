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
  probability: number
  level: 'Low' | 'Medium' | 'High' | 'Critical'
  signals: UrlSignal[]
}

const BRANDS = [
  'sbi', 'hdfc', 'icici', 'axis', 'kotak', 'npci', 'upi', 'uidai',
  'indiapost', 'paytm', 'phonepe', 'gpay', 'irctc', 'epfo', 'incometax',
  'google', 'amazon', 'flipkart',
]
const SUSPICIOUS_TLDS = new Set(['xyz', 'top', 'click', 'icu', 'tk', 'gq', 'ml', 'cf', 'work'])
const PHISHING_TOKENS = ['kyc-update', 'verify-pan', 'refund-claim', 'account-block']
const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'rb.gy', 'cutt.ly'])
const LOOKALIKE_MAP: Record<string, string> = {
  'а': 'a', 'ɑ': 'a', 'с': 'c', 'ԁ': 'd', 'е': 'e', 'ҽ': 'e',
  'һ': 'h', 'і': 'i', 'ј': 'j', 'к': 'k', 'ӏ': 'l', 'ո': 'n',
  'о': 'o', 'р': 'p', 'ԛ': 'q', 'ѕ': 's', 'т': 't', 'υ': 'u',
  'ν': 'v', 'х': 'x', 'у': 'y', 'з': 'z', 'Α': 'a', 'Β': 'b',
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

export function analyzeUrl(input: string): UrlAnalysis {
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
      input: raw, normalizedUrl: null, hostname: null, score: 0, probability: 0,
      level: 'Low', signals: [{ id: 'invalid', title: 'URL could not be parsed', detail: 'Enter a complete web address with a valid hostname.', weight: 0 }],
    }
  }

  const hostname = parsed.hostname.toLowerCase()
  const visibleHost = raw.toLowerCase().split(/[/?#]/, 1)[0].replace(/^[a-z][a-z\d+.-]*:\/\//, '').split('@').pop() ?? ''
  const asciiLabel = hostname.replace(/^www\./, '').split('.')[0] ?? ''
  const unicodeLabel = visibleHost.replace(/:\d+$/, '').split('.')[0] ?? ''
  const deconfusedLabel = Array.from(unicodeLabel, (character) => LOOKALIKE_MAP[character] ?? character).join('').toLowerCase()

  if (hostname.includes('xn--') || /[\u0370-\u03ff\u0400-\u052f]/u.test(raw)) {
    addSignal(signals, { id: 'idn', title: 'Internationalized or punycode hostname', detail: 'This address uses encoded or non-Latin characters. Inspect the registered domain carefully; visual similarity does not establish ownership.', weight: 2.3 })
  } else if (deconfusedLabel !== asciiLabel && /[\u0370-\u03ff\u0400-\u052f]/u.test(unicodeLabel)) {
    addSignal(signals, { id: 'mixed-script', title: 'Possible mixed-script look-alike', detail: 'Some hostname characters resemble Latin letters but come from another writing system.', weight: 2.6 })
  }

  const hostParts = hostname.split('.')
  const registrableCandidate = hostParts.length > 1 ? hostParts.slice(0, -1).join('.') : hostname
  const brandMatch = BRANDS.find((brand) => {
    const labels = registrableCandidate.split('.')
    return labels.some((label) => {
      if (label === brand || label.length < 3) return false
      const withLureWordsRemoved = label.replace(/(?:login|secure|verify|account|bank|update|support|online|offers)/g, '').replace(/[-.]/g, '')
      if (withLureWordsRemoved === brand) return true
      const distance = levenshtein(label, brand)
      return (distance === 1 && Math.min(label.length, brand.length) >= 4) || (jaroWinkler(label, brand) >= 0.88 && distance <= 2)
    })
  })
  if (brandMatch) {
    addSignal(signals, { id: 'brand-typo', title: 'Possible brand typosquatting', detail: `A hostname label resembles “${brandMatch}” but is not an exact match. Visit the organization through a known address instead.`, weight: 2.1 })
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

  const normalizedText = `${hostname}${parsed.pathname}${parsed.search}`.toLowerCase()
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
  const probability = Math.round((1 / (1 + Math.exp(-(weightedScore - 2.25)))) * 100)
  const level = probability >= 80 ? 'Critical' : probability >= 60 ? 'High' : probability >= 35 ? 'Medium' : 'Low'
  return {
    input: raw,
    normalizedUrl: parsed.href,
    hostname,
    score: probability,
    probability,
    level,
    signals,
  }
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/(?:https?:\/\/|www\.)[^\s<>"'`]+/gi) ?? []
  return [...new Set(matches.map((item) => item.replace(/[),.!?;:]+$/, '')))]
}
