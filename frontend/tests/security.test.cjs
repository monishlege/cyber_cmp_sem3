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
require.extensions['.tsx'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8')
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  module._compile(output, filename)
}

const { analyzeUrl, analyzeWebsiteWithAi, MAX_URL_LENGTH } = require('../src/lib/url-analyzer.ts')
const { analyzeCallWithAi, analyzeMessageWithAi, analyzePasswordWithAi, analyzePermissionsWithAi } = require('../src/lib/ai-analysis.ts')
const { analyzeMessage, MAX_MESSAGE_LENGTH, permissionRisk } = require('../src/lib/security.ts')
const { estimateCrackTime, estimatePassword, MAX_PASSWORD_LENGTH } = require('../src/lib/password-analyzer.ts')
const { clearLocalProfile, exportLocalProfile, exportTrainingCsv, readLocalProfile, writeLocalProfile } = require('../src/lib/storage.ts')
const { localizeText } = require('../src/i18n/localize.tsx')
const { languages } = require('../src/i18n/languages.ts')
const { getDictionary } = require('../src/i18n/dictionaries/index.ts')
const { allSiteTextKeys, getSiteText } = require('../src/i18n/site-text.ts')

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
  assert.ok(result.score >= 60)
})

test('known official brand domains are not treated as look-alikes', () => {
  for (const url of ['https://www.sbi.co.in', 'https://accounts.google.com', 'https://support.apple.com', 'https://google.com.', 'https://www.amazon.co.in']) {
    assert.ok(!analyzeUrl(url).signals.some((signal) => signal.id === 'brand-typo'), url)
  }
})

test('exact brand labels on an unrelated domain are flagged', () => {
  const result = analyzeUrl('https://login.google.example/account')
  assert.ok(result.signals.some((signal) => signal.id === 'brand-typo'))
})

test('punycode hostname is flagged', () => {
  const result = analyzeUrl('https://xn--pple-43d.com')
  assert.ok(result.signals.some((signal) => signal.id === 'idn'))
})

test('on-device AI website review summarizes URL findings and safe next actions', () => {
  const suspicious = analyzeWebsiteWithAi(analyzeUrl('https://sbi-login.xyz/kyc-update'))
  assert.equal(suspicious.verdict, 'Likely suspicious')
  assert.ok(suspicious.summary.includes('sbi-login.xyz'))
  assert.ok(suspicious.observations.length > 0)
  assert.match(suspicious.nextAction, /Do not enter credentials/)

  const clean = analyzeWebsiteWithAi(analyzeUrl('https://accounts.google.com'))
  assert.equal(clean.verdict, 'No clear suspicious signals')
  assert.equal(clean.confidence, 'Low')
  assert.equal(analyzeWebsiteWithAi(analyzeUrl('https://')), null)
})

test('on-device AI reviews summarize message, password, call, and permission findings', () => {
  const messageReview = analyzeMessageWithAi(analyzeMessage('Urgent, share your OTP now'))
  assert.equal(messageReview.verdict, 'Needs closer review')
  assert.match(messageReview.nextAction, /Pause before acting/)

  const passwordReview = analyzePasswordWithAi(estimatePassword('Password123'))
  assert.equal(passwordReview.verdict, 'Needs closer review')
  assert.ok(!JSON.stringify(passwordReview).includes('Password123'))

  const callReview = analyzeCallWithAi('Critical', ['Secret transfer demand', 'OTP request'])
  assert.equal(callReview.verdict, 'Likely suspicious')
  assert.match(callReview.nextAction, /End the call/)

  const permissionReview = analyzePermissionsWithAi(
    { level: 'Critical', hasSensitivePair: true, hasInstallChain: true, hasOverlayChain: false },
    [{ label: 'Read SMS', purpose: 'Can expose codes.' }],
  )
  assert.equal(permissionReview.verdict, 'Likely suspicious')
  assert.ok(permissionReview.observations.some((item) => item.includes('Accessibility combined')))
})

test('mixed-script hostnames and percent-encoded lure paths are detected', () => {
  const mixedScript = analyzeUrl('https://раypal.example')
  assert.ok(mixedScript.signals.some((signal) => signal.id === 'mixed-script'))
  assert.ok(mixedScript.signals.some((signal) => signal.id === 'idn'))
  assert.ok(mixedScript.signals.some((signal) => signal.id === 'brand-typo'))

  for (const url of [
    'https://example.com/%6b%79%63-update',
    'https://example.com/%256b%2579%2563-update',
    'https://example.com/account-suspended',
  ]) {
    assert.ok(analyzeUrl(url).signals.some((signal) => signal.id === 'path-token'), url)
  }
})

test('malformed and oversized URLs return bounded invalid-input results', () => {
  const malformed = analyzeUrl('https://')
  assert.equal(malformed.normalizedUrl, null)
  assert.equal(malformed.signals[0].id, 'invalid')

  const oversized = analyzeUrl(`https://${'a'.repeat(MAX_URL_LENGTH)}`)
  assert.equal(oversized.normalizedUrl, null)
  assert.equal(oversized.input.length, MAX_URL_LENGTH)
  assert.match(oversized.signals[0].detail, new RegExp(String(MAX_URL_LENGTH)))
})

test('message analysis matches Hinglish scam terms and analyzes extracted links', () => {
  const result = analyzeMessage('KYC band, khata block. OTP bhejo: https://sbi-login.xyz/kyc-update')
  assert.ok(result.score >= 51)
  assert.equal(result.urls.length, 1)
  assert.ok(result.findings.some((finding) => finding.title === 'Suspicious URL indicators'))
})

test('empty messages are handled and oversized messages fail explicitly', () => {
  assert.equal(analyzeMessage('  ').score, 0)
  assert.throws(() => analyzeMessage('x'.repeat(MAX_MESSAGE_LENGTH + 1)), RangeError)
})

test('password analysis bounds input and crack-time output', () => {
  const estimate = estimatePassword('correct horse battery staple')
  assert.ok(Number.isFinite(estimate.entropy))
  assert.ok(Number.isFinite(estimate.shannon))
  assert.equal(estimatePassword('').entropy, 0)
  assert.throws(() => estimatePassword('x'.repeat(MAX_PASSWORD_LENGTH + 1)), RangeError)
  assert.equal(/Infinity|NaN/.test(estimateCrackTime(1023)), false)
})

test('toxic permission combinations raise independent risk flags', () => {
  const smsAccessibility = permissionRisk(['sms', 'accessibility'])
  const sideloadOverlay = permissionRisk(['install', 'overlay'])
  assert.equal(smsAccessibility.hasSensitivePair, true)
  assert.equal(sideloadOverlay.hasOverlayChain, true)
  assert.ok(sideloadOverlay.score > 0)
  assert.deepEqual(permissionRisk(['sms', 'accessibility', 'sms']), permissionRisk(['sms', 'accessibility']))
})

test('training storage and exports keep only validated anonymized summary fields', () => {
  const saved = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
      removeItem: (key) => saved.delete(key),
    },
  })

  const session = {
    completedAt: '2025-01-02T03:04:05.000Z',
    correct: 4,
    total: 6,
    message: 'private message text',
  }
  assert.equal(writeLocalProfile({ sessions: [session] }), true)
  assert.deepEqual(JSON.parse(saved.values().next().value).sessions, [{
    completedAt: session.completedAt,
    correct: 4,
    total: 6,
  }])
  assert.deepEqual(readLocalProfile().sessions[0], {
    completedAt: session.completedAt,
    correct: 4,
    total: 6,
  })
  assert.deepEqual(exportLocalProfile({ sessions: [session] }).trainingSessions[0], {
    completedAt: session.completedAt,
    correct: 4,
    total: 6,
  })
  assert.equal(exportTrainingCsv({ sessions: [session] }).split('\r\n')[1], '"2025-01-02T03:04:05.000Z","4","6","67"')
  assert.equal(clearLocalProfile(), true)
  assert.deepEqual(readLocalProfile().sessions, [])
})

test('language selector and dictionaries cover English plus all scheduled languages', () => {
  assert.equal(languages.length, 23)
  for (const language of languages) {
    const dictionary = getDictionary(language.code)
    assert.ok(dictionary.listen)
    assert.ok(dictionary.passwordPrivacy)
    for (const key of allSiteTextKeys) assert.ok(getSiteText(language.code, key).length > 0)
  }
  assert.equal(languages.find((language) => language.code === 'ur').dir, 'rtl')
  assert.equal(languages.find((language) => language.code === 'ks').dir, 'rtl')
  assert.equal(languages.find((language) => language.code === 'sd').dir, 'rtl')
})

test('Kannada localizes every scenario quiz prompt, choice, and explanation', () => {
  const quizCopy = [
    'A buyer says they sent money and asks you to approve a collect request.',
    '“Accept the UPI request to receive your payment.”',
    'Approve the request to receive the money',
    'Decline it and check your bank app for incoming funds',
    'Share your UPI PIN so they can complete the transfer',
    'A UPI collect request asks you to pay. You never need to enter your PIN to receive money.',
    'A caller threatens arrest and demands a transfer to a “safe account.”',
    '“Stay on this video call. Do not speak to your family while our investigation is active.”',
    'Keep the call secret and move your savings',
    'End the call and verify independently with the named agency',
    'Send an OTP so they can confirm your identity',
    'Officials do not conduct digital arrests or ask you to transfer money to clear an investigation. End contact and verify through official channels.',
    'A text warns your bank account will be blocked unless you update KYC.',
    'The SMS asks you to open an unfamiliar link and upload identity documents.',
    'Open the link before the deadline',
    'Use the bank’s official app or verified contact to check',
    'Reply with your Aadhaar and PAN numbers',
    'Urgent KYC messages can lead to identity theft. Verify through the bank’s official app or contact details you find independently.',
    'A recruiter promises a job after you pay a refundable registration fee.',
    'The offer arrived over chat, asks for payment today, and has no verifiable company contact.',
    'Pay to secure the role',
    'Verify the company and recruiter using independently found contacts',
    'Send your bank login to confirm salary details',
    'Legitimate hiring should not require an urgent personal payment or banking credentials. Verify the role through the company’s official careers page.',
    'A support agent asks you to install an APK sent in a message.',
    'They say the app is needed to refund a failed payment.',
    'Install it and grant requested permissions',
    'Do not install it; contact the provider through its official app',
    'Disable security protections to allow installation',
    'Untrusted APKs can steal data or enable remote control. A refund never requires installing an app from a message.',
    'A familiar voice urgently asks you to send money and keep it secret.',
    'The call sounds like a relative but the number is unfamiliar.',
    'Transfer immediately because you recognize the voice',
    'Call the person back on a known number and use a family check phrase',
    'Share an OTP so they can prove who they are',
    'Voice cloning can imitate someone you know. Verify using a separate trusted channel and never share authentication codes.',
  ]
  for (const text of quizCopy) assert.notEqual(localizeText('kn', text), text, `Untranslated Kannada quiz copy: ${text}`)
  assert.match(localizeText('kn', 'You identified 6 of 6 safer responses. The explanations are the useful part; take them into the next unexpected message.'), /ನೀವು 6 ರಲ್ಲಿ 6/)
  assert.equal(localizeText('kn', 'High risk signals found'), 'ಹೆಚ್ಚಿನ ಅಪಾಯದ ಸೂಚನೆಗಳು ಕಂಡುಬಂದಿವೆ')
  assert.notEqual(localizeText('kn', 'Do not reply, open links, or send money. Verify through a separate, trusted channel and report the message.'), 'Do not reply, open links, or send money. Verify through a separate, trusted channel and report the message.')
})
