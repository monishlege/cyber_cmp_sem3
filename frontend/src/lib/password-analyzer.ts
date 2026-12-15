export const MAX_PASSWORD_LENGTH = 1024

export type PasswordEstimate = {
  entropy: number
  shannon: number
  signals: string[]
}

export function estimatePassword(password: string): PasswordEstimate {
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new RangeError(`Password input exceeds the ${MAX_PASSWORD_LENGTH}-character limit.`)
  }

  const groups = [
    /[a-z]/.test(password) ? 26 : 0,
    /[A-Z]/.test(password) ? 26 : 0,
    /\d/.test(password) ? 10 : 0,
    /[^a-zA-Z0-9]/.test(password) ? 33 : 0,
  ].reduce((sum, size) => sum + size, 0)
  const frequencies = new Map<string, number>()
  for (const character of password) frequencies.set(character, (frequencies.get(character) ?? 0) + 1)
  const shannon = [...frequencies.values()].reduce((total, count) => {
    const probability = count / Math.max(password.length, 1)
    return total - probability * Math.log2(probability)
  }, 0)
  const lower = password.toLowerCase()
  const signals: string[] = []
  if (/^(?:123456|12345678|password|qwerty|admin|india@123|letmein)/i.test(password)) signals.push('Common password or predictable prefix')
  if (/qwerty|asdf|zxcv|1qaz|zaq1/i.test(lower)) signals.push('Keyboard sequence')
  if (/(?:19|20)\d{2}|(?:0[1-9]|[12]\d|3[01])(?:0[1-9]|1[0-2])(?:19|20)\d{2}|\d{8}/.test(password)) signals.push('Possible date or year pattern')
  if (/(.)\1{3,}/.test(password)) signals.push('Repeated characters')
  if (password.length < 12) signals.push('Shorter than 12 characters')

  const rawEntropy = password.length * Math.log2(Math.max(groups, 1))
  return {
    entropy: Math.max(0, Math.round(rawEntropy - signals.length * 8)),
    shannon,
    signals,
  }
}

export function estimateCrackTime(entropy: number): string {
  const seconds = Math.pow(2, Math.min(entropy, 1023)) / 1e10
  if (seconds < 1) return 'under a second'
  if (seconds < 3600) return `${Math.round(seconds)} seconds`
  if (seconds < 86400) return `${Math.max(1, Math.round(seconds / 3600))} hours`
  if (seconds < 31536000) return `${Math.max(1, Math.round(seconds / 86400))} days`
  const years = seconds / 31536000
  return years >= 1e9 ? 'over 1 billion years' : `${Math.max(1, Math.round(years))} years`
}
