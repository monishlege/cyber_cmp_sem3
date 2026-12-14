const fs = require('node:fs')
const ts = require('typescript')
const test = require('node:test')
const assert = require('node:assert/strict')

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8')
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  module._compile(output, filename)
}

const { analyzeUrl } = require('../src/lib/url-analyzer.ts')
const { analyzeMessage, permissionRisk } = require('../src/lib/security.ts')
const { languages } = require('../src/i18n/languages.ts')
const { getDictionary } = require('../src/i18n/dictionaries/index.ts')
const { getSiteText, siteTextKeys } = require('../src/i18n/site-text.ts')

test('ordinary HTTPS host does not receive high-risk indicators', () => {
  const result = analyzeUrl('https://accounts.google.com')
  assert.equal(result.level, 'Low')
  assert.equal(result.hostname, 'accounts.google.com')
})

test('brand look-alike, suspicious suffix, and phishing path are explained', () => {
  const result = analyzeUrl('https://sbi-login.xyz/kyc-update')
  const signalIds = result.signals.map((signal) => signal.id)
  assert.ok(signalIds.includes('brand-typo'))
  assert.ok(signalIds.includes('tld'))
  assert.ok(signalIds.includes('path-token'))
  assert.ok(result.probability >= 60)
})

test('punycode hostname is flagged', () => {
  const result = analyzeUrl('https://xn--pple-43d.com')
  assert.ok(result.signals.some((signal) => signal.id === 'idn'))
})

test('message analysis matches Hinglish scam terms and analyzes extracted links', () => {
  const result = analyzeMessage('KYC band, khata block. OTP bhejo: https://sbi-login.xyz/kyc-update')
  assert.ok(result.score >= 51)
  assert.equal(result.urls.length, 1)
  assert.ok(result.findings.some((finding) => finding.title === 'Suspicious URL indicators'))
})

test('toxic permission combinations raise independent risk flags', () => {
  const smsAccessibility = permissionRisk(['sms', 'accessibility'])
  const sideloadOverlay = permissionRisk(['install', 'overlay'])
  assert.equal(smsAccessibility.hasSensitivePair, true)
  assert.equal(sideloadOverlay.hasOverlayChain, true)
  assert.ok(sideloadOverlay.score > 0)
})

test('language selector and dictionaries cover English plus all scheduled languages', () => {
  assert.equal(languages.length, 23)
  for (const language of languages) {
    const dictionary = getDictionary(language.code)
    assert.ok(dictionary.listen)
    assert.ok(dictionary.passwordPrivacy)
    for (const key of siteTextKeys) assert.ok(getSiteText(language.code, key).length > 0)
  }
  assert.equal(languages.find((language) => language.code === 'ur').dir, 'rtl')
  assert.equal(languages.find((language) => language.code === 'ks').dir, 'rtl')
  assert.equal(languages.find((language) => language.code === 'sd').dir, 'rtl')
})
