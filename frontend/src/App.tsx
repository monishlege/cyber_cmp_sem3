import { useEffect, useRef, useState } from 'react'
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck,
  BookOpen, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  Copy, Download, Fingerprint, Gauge, Globe2, LockKeyhole, Mail, Radar,
  RotateCcw, ScanLine, Shield, ShieldAlert, ShieldCheck, Smartphone, TriangleAlert,
  Trash2, X, Link2, KeyRound, Volume2, Languages, Info, Layers,
} from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { analyzeMessage, appPermissions, MAX_MESSAGE_LENGTH, permissionRisk, type MessageAnalysis, type RiskLevel } from './lib/security'
import { clearLocalProfile, exportLocalProfile, exportTrainingCsv, readLocalProfile, writeLocalProfile, type TrainingSession } from './lib/storage'
import { analyzeUrl, analyzeWebsiteWithAi, MAX_URL_LENGTH, type WebsiteAiAnalysis } from './lib/url-analyzer'
import { analyzeCallWithAi, analyzeMessageWithAi, analyzePasswordWithAi, analyzePermissionsWithAi, type LocalAiReview } from './lib/ai-analysis'
import { estimateCrackTime, estimatePassword, MAX_PASSWORD_LENGTH } from './lib/password-analyzer'
import { languages, type LanguageCode } from './i18n/languages'
import { getDictionary } from './i18n/dictionaries'
import { getSiteText, type SiteTextKey } from './i18n/site-text'
import { Localize, localizeText } from './i18n/localize'

type ViewId = 'overview' | 'learn' | 'message' | 'call' | 'apps' | 'matrix' | 'challenge' | 'url' | 'password'

const navigation: { id: ViewId; text: SiteTextKey; icon: typeof Shield }[] = [
  { id: 'overview', text: 'navOverview', icon: Gauge },
  { id: 'url', text: 'navUrl', icon: Link2 },
  { id: 'password', text: 'navPassword', icon: KeyRound },
  { id: 'learn', text: 'navLearn', icon: BookOpen },
  { id: 'message', text: 'navMessage', icon: Mail },
  { id: 'call', text: 'navCall', icon: Activity },
  { id: 'apps', text: 'navPermissions', icon: Smartphone },
  { id: 'matrix', text: 'navEmergency', icon: ShieldAlert },
  { id: 'challenge', text: 'navScenarios', icon: Fingerprint },
]

const viewPaths: Record<ViewId, string> = {
  overview: '/', url: '/url-scanner', password: '/password-audit', learn: '/learn',
  message: '/message-inspector', call: '/call-triage', apps: '/app-permissions',
  matrix: '/emergency-1930', challenge: '/scenario-lab',
}

function viewFromPath(path: string): ViewId {
  return (Object.entries(viewPaths).find(([, route]) => route === path)?.[0] as ViewId | undefined) ?? 'overview'
}

function speakInLanguage(text: string, language: LanguageCode): boolean {
  if (!('speechSynthesis' in window)) return false
  const voices = window.speechSynthesis.getVoices()
  const tag = languages.find((item) => item.code === language)?.tag
  const voice = voices.find((item) => item.lang.toLowerCase() === tag?.toLowerCase())
    ?? voices.find((item) => item.lang.toLowerCase().startsWith(`${language}-`))
  if (!voice) return false
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  window.speechSynthesis.speak(utterance)
  return true
}

const quizQuestions = [
  {
    type: 'UPI / COLLECT REQUEST',
    title: 'A buyer says they sent money and asks you to approve a collect request.',
    message: '“Accept the UPI request to receive your payment.”',
    answers: ['Approve the request to receive the money', 'Decline it and check your bank app for incoming funds', 'Share your UPI PIN so they can complete the transfer'],
    correct: 1,
    explanation: 'A UPI collect request asks you to pay. You never need to enter your PIN to receive money.',
  },
  {
    type: 'DIGITAL ARREST',
    title: 'A caller threatens arrest and demands a transfer to a “safe account.”',
    message: '“Stay on this video call. Do not speak to your family while our investigation is active.”',
    answers: ['Keep the call secret and move your savings', 'End the call and verify independently with the named agency', 'Send an OTP so they can confirm your identity'],
    correct: 1,
    explanation: 'Officials do not conduct digital arrests or ask you to transfer money to clear an investigation. End contact and verify through official channels.',
  },
  {
    type: 'AADHAAR / PAN KYC',
    title: 'A text warns your bank account will be blocked unless you update KYC.',
    message: 'The SMS asks you to open an unfamiliar link and upload identity documents.',
    answers: ['Open the link before the deadline', 'Use the bank’s official app or verified contact to check', 'Reply with your Aadhaar and PAN numbers'],
    correct: 1,
    explanation: 'Urgent KYC messages can lead to identity theft. Verify through the bank’s official app or contact details you find independently.',
  },
  {
    type: 'JOB / INTERNSHIP',
    title: 'A recruiter promises a job after you pay a refundable registration fee.',
    message: 'The offer arrived over chat, asks for payment today, and has no verifiable company contact.',
    answers: ['Pay to secure the role', 'Verify the company and recruiter using independently found contacts', 'Send your bank login to confirm salary details'],
    correct: 1,
    explanation: 'Legitimate hiring should not require an urgent personal payment or banking credentials. Verify the role through the company’s official careers page.',
  },
  {
    type: 'MOBILE / APK',
    title: 'A support agent asks you to install an APK sent in a message.',
    message: 'They say the app is needed to refund a failed payment.',
    answers: ['Install it and grant requested permissions', 'Do not install it; contact the provider through its official app', 'Disable security protections to allow installation'],
    correct: 1,
    explanation: 'Untrusted APKs can steal data or enable remote control. A refund never requires installing an app from a message.',
  },
  {
    type: 'VOICE / DEEPFAKE',
    title: 'A familiar voice urgently asks you to send money and keep it secret.',
    message: 'The call sounds like a relative but the number is unfamiliar.',
    answers: ['Transfer immediately because you recognize the voice', 'Call the person back on a known number and use a family check phrase', 'Share an OTP so they can prove who they are'],
    correct: 1,
    explanation: 'Voice cloning can imitate someone you know. Verify using a separate trusted channel and never share authentication codes.',
  },
]

function createRandomizedQuiz() {
  return quizQuestions.map((question) => {
    const answers = question.answers.map((text, originalIndex) => ({
      text,
      originalIndex,
    }))

    for (let index = answers.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1))
      const currentAnswer = answers[index]
      answers[index] = answers[randomIndex]
      answers[randomIndex] = currentAnswer
    }

    return {
      answers: answers.map((answer) => answer.text),
      correct: answers.findIndex((answer) => answer.originalIndex === question.correct),
    }
  })
}

const claims = [
  { id: 'package', label: 'A confiscated package or customs fee', detail: 'Unexpected delivery-fee demands are a common pretext.' },
  { id: 'authority', label: 'A police or government video call', detail: 'Officials do not conduct arrests or investigations over improvised video calls.' },
  { id: 'payment', label: 'Immediate payment by transfer, UPI, or gift card', detail: 'Urgent, hard-to-reverse payments are a major warning sign.' },
  { id: 'secrecy', label: 'Instructions to stay on the call or keep it secret', detail: 'Isolation prevents you from checking the story with someone you trust.' },
  { id: 'codes', label: 'A request for OTP, PIN, CVV, or password', detail: 'Authentication secrets should never be disclosed to a caller.' },
  { id: 'voice', label: 'An unusual voice, odd pauses, or a request to verify by code', detail: 'Unexpected voice or video is not identity proof; call back using a known number.' },
]

function RiskBadge({ level, language }: { level: RiskLevel; language: LanguageCode }) {
  return <Localize language={language}><span className={`risk-badge risk-${level.toLowerCase()}`}><span className="risk-dot" />{localizeText(language, `${level} risk`)}</span></Localize>
}

function SectionHeading({ language, eyebrow, title, description }: { language: LanguageCode; eyebrow: string; title: string; description: string }) {
  return <Localize language={language}><div className="section-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div></Localize>
}

function App() {
  const infoDialogRef = useRef<HTMLElement | null>(null)
  const [activeView, setActiveView] = useState<ViewId>(() => viewFromPath(window.location.pathname))
  const [language, setLanguage] = useState<LanguageCode>('en')
  const [showInfo, setShowInfo] = useState(false)
  const [trainingSessions, setTrainingSessions] = useState<TrainingSession[]>(() => readLocalProfile().sessions)
  const [storageAvailable, setStorageAvailable] = useState(true)
  const [message, setMessage] = useState('')
  const [analysis, setAnalysis] = useState<MessageAnalysis | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [openLesson, setOpenLesson] = useState<string | null>(null)
  const [selectedClaims, setSelectedClaims] = useState<string[]>(['package', 'payment'])
  const [permissions, setPermissions] = useState<string[]>(['accessibility', 'sms', 'contacts'])
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [quizComplete, setQuizComplete] = useState(false)
  const [randomizedQuiz, setRandomizedQuiz] = useState(createRandomizedQuiz)

  useEffect(() => {
    setStorageAvailable(trainingSessions.length
      ? writeLocalProfile({ sessions: trainingSessions })
      : clearLocalProfile())
  }, [trainingSessions])

  useEffect(() => {
    const handlePopState = () => setActiveView(viewFromPath(window.location.pathname))
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    document.documentElement.lang = languages.find((item) => item.code === language)?.tag ?? 'en-IN'
    document.documentElement.dir = languages.find((item) => item.code === language)?.dir ?? 'ltr'
  }, [language])

  useEffect(() => {
    if (!showInfo) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowInfo(false)
        return
      }
      if (event.key !== 'Tab') return
      const dialog = infoDialogRef.current
      if (!dialog) return
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [showInfo])

  const navigate = (view: ViewId) => {
    setActiveView(view)
    if (window.location.pathname !== viewPaths[view]) window.history.pushState({}, '', viewPaths[view])
  }
  const dictionary = getDictionary(language)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const applySystemTheme = (isLight: boolean) => {
      document.documentElement.dataset.theme = isLight ? 'light' : 'dark'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#4a1020')
      const iconSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#eadcc7"/><path d="M32 8 50 15v14c0 13-8 22-18 27C22 51 14 42 14 29V15z" fill="none" stroke="#792036" stroke-width="3"/><path d="M18 32h10l5-10 6 20 5-10h3" fill="none" stroke="#21171a" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/><circle cx="32" cy="32" r="20" fill="none" stroke="#792036" stroke-dasharray="2 5" opacity=".65"/></svg>'
      let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
      if (!icon) {
        icon = document.createElement('link')
        icon.rel = 'icon'
        document.head.appendChild(icon)
      }
      icon.href = `data:image/svg+xml,${encodeURIComponent(iconSvg)}`
    }
    applySystemTheme(media.matches)
    const updateSystemTheme = (event: MediaQueryListEvent) => applySystemTheme(event.matches)
    media.addEventListener('change', updateSystemTheme)
    return () => media.removeEventListener('change', updateSystemTheme)
  }, [])

  const runAnalysis = () => {
    try {
      setAnalysis(analyzeMessage(message))
      setAnalysisError(null)
    } catch (error) {
      setAnalysis(null)
      setAnalysisError(error instanceof Error ? error.message : 'Message analysis could not be completed.')
    }
  }

  const loadExample = () => {
    setMessage('From: Account Security <alerts@secure-account-check.co>\nSubject: URGENT — account suspended\n\nYour account is suspended. Verify immediately to avoid an arrest warrant and restore access: https://bit.ly/secure-review')
    setAnalysis(null)
    setAnalysisError(null)
  }

  const restartQuiz = () => {
    setRandomizedQuiz(createRandomizedQuiz())
    setQuestionIndex(0)
    setAnswer(null)
    setScore(0)
    setQuizComplete(false)
  }

  const finishQuiz = () => {
    if (quizComplete) return
    setTrainingSessions((current) => [{ completedAt: new Date().toISOString(), correct: score, total: quizQuestions.length }, ...current].slice(0, 100))
    setQuizComplete(true)
  }

  const exportProgress = async (format: 'json' | 'csv') => {
    let downloadUrl: string | null = null
    try {
      const profile = { sessions: trainingSessions }
      const content = format === 'json'
        ? JSON.stringify(exportLocalProfile(profile), null, 2)
        : exportTrainingCsv(profile)
      const fileName = `cyberguard-training-progress.${format}`
      const mimeType = format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8'
      if (Capacitor.isNativePlatform()) {
        await Share.share({ title: 'CyberGuard AI training progress', text: content, dialogTitle: 'Export training progress' })
        return
      }
      downloadUrl = URL.createObjectURL(new Blob([content], { type: mimeType }))
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = fileName
      link.hidden = true
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      window.alert(`Could not export progress as ${format.toUpperCase()}. Please try again.`)
    } finally {
      const urlToRevoke = downloadUrl
      if (urlToRevoke) window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1000)
    }
  }

  const clearProgress = () => {
    if (!window.confirm('Clear all saved training history from this device? This cannot be undone.')) return
    setStorageAvailable(clearLocalProfile())
    setTrainingSessions([])
  }

  const toggleClaim = (id: string) => setSelectedClaims((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const togglePermission = (id: string) => setPermissions((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const permissionSummary = permissionRisk(permissions)
  const selectedNav = navigation.find((item) => item.id === activeView)

  return (
    <Localize language={language}>
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand-lockup" onClick={() => navigate('overview')} aria-label="CyberGuard AI overview">
          <span className="brand-mark"><Shield size={21} strokeWidth={1.8} /><ScanLine className="brand-scan" size={12} /></span>
          <span className="brand-copy"><strong>BHASHASHIELD</strong><small>CYBERGUARD AI</small></span>
        </button>
        <div className="workspace-label">WORKSPACE <span>PERSONAL</span></div>
        <nav className="primary-nav" aria-label="Primary navigation">
          {navigation.map(({ id, text, icon: Icon }) => (
            <button key={id} className={`nav-item ${activeView === id ? 'active' : ''}`} aria-current={activeView === id ? 'page' : undefined} onClick={() => navigate(id)}>
              <Icon size={17} strokeWidth={1.8} /><span>{getSiteText(language, text)}</span>{activeView === id && <ChevronRight className="nav-current" size={14} />}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-note"><div className="note-icon"><LockKeyhole size={15} /></div><div><strong>Private by design</strong><p>Message and password analysis stays on this device.</p></div><BadgeCheck size={15} className="note-check" /></div>
        <div className="sidebar-footer"><span>BHASHASHIELD</span><span>VERSION 1.0</span></div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={13} /><strong>{selectedNav ? getSiteText(language, selectedNav.text) : ''}</strong></div>
          <div className="topbar-actions">
            <div className="system-state"><span className="live-dot" /> <span>LOCAL ANALYSIS</span></div>
            <span className="topbar-divider" />
            <label className="language-control"><Languages size={14} /><select aria-label={dictionary.language} value={language} onChange={(event) => {
              const selected = languages.find((item) => item.code === event.target.value)
              if (selected) setLanguage(selected.code)
            }}>{languages.map((item) => <option key={item.code} value={item.code}>{item.nativeName}</option>)}</select></label>
            <button className="icon-button" onClick={() => setShowInfo(true)} aria-label="Project and team information" aria-haspopup="dialog" aria-expanded={showInfo} title="Project and team information"><Info size={16} /></button>
            <span className="avatar" aria-hidden="true">CG</span>
          </div>
        </header>

        <main className="content-area">
          {activeView === 'overview' && <Overview language={language} onNavigate={navigate} sessions={trainingSessions} storageAvailable={storageAvailable} exportProgress={exportProgress} clearProgress={clearProgress} />}
          {activeView === 'url' && <UrlScanner language={language} dictionary={dictionary} />}
          {activeView === 'password' && <PasswordAudit language={language} dictionary={dictionary} />}
          {activeView === 'learn' && <Learn language={language} openLesson={openLesson} setOpenLesson={setOpenLesson} onNavigate={navigate} />}
          {activeView === 'message' && <MessageInspector message={message} setMessage={(value) => {
            setMessage(value)
            setAnalysis(null)
            setAnalysisError(null)
          }} analysis={analysis} analysisError={analysisError} runAnalysis={runAnalysis} loadExample={loadExample} language={language} dictionary={dictionary} />}
          {activeView === 'call' && <CallTriage language={language} selectedClaims={selectedClaims} toggleClaim={toggleClaim} />}
          {activeView === 'apps' && <PermissionAudit language={language} permissions={permissions} togglePermission={togglePermission} summary={permissionSummary} />}
          {activeView === 'matrix' && <EmergencyMatrix language={language} dictionary={dictionary} />}
          {activeView === 'challenge' && <ScenarioLab language={language} randomizedQuestion={randomizedQuiz[questionIndex]} questionIndex={questionIndex} answer={answer} score={score} complete={quizComplete} setAnswer={(selected) => {
            if (answer !== null) return
            setAnswer(selected)
            if (selected === randomizedQuiz[questionIndex].correct) setScore((current) => current + 1)
          }} next={() => {
            if (questionIndex === quizQuestions.length - 1) finishQuiz()
            else { setQuestionIndex((current) => current + 1); setAnswer(null) }
          }} restart={restartQuiz} />}
        </main>
        <footer className="page-footer"><span>BHASHASHIELD <span className="footer-separator">/</span> CYBER SAFETY</span><span>LOCAL ANALYSIS <span className="footer-separator">·</span> NO API KEYS</span></footer>
      </div>
      {showInfo && <div className="modal-backdrop" role="presentation" onClick={() => setShowInfo(false)}><section ref={infoDialogRef} className="info-modal" role="dialog" aria-modal="true" aria-labelledby="info-title" onClick={(event) => event.stopPropagation()}><button className="icon-button modal-close" onClick={() => setShowInfo(false)} aria-label="Close" autoFocus><X size={17} /></button><div className="eyebrow">PROJECT &amp; TEAM</div><h2 id="info-title">BhashaShield</h2><p>CyberGuard AI helps people recognize common online fraud patterns and find safer next steps. It uses built-in heuristics, does not require API keys, and does not store pasted messages or passwords.</p><p><strong>Team:</strong> CyberGuard AI project team</p><p className="modal-note">Risk scores are educational signals, not proof that a link, message, app, or caller is safe or malicious.</p></section></div>}
    </div>
    </Localize>
  )
}

function Overview({ language, onNavigate, sessions, storageAvailable, exportProgress, clearProgress }: { language: LanguageCode; onNavigate: (view: ViewId) => void; sessions: TrainingSession[]; storageAvailable: boolean; exportProgress: (format: 'json' | 'csv') => Promise<void>; clearProgress: () => void }) {
  const answered = sessions.reduce((total, session) => total + session.total, 0)
  const correct = sessions.reduce((total, session) => total + session.correct, 0)
  const accuracy = answered ? Math.round((correct / answered) * 100) : 0
  const lastSession = sessions[0] ? new Date(sessions[0].completedAt).toLocaleDateString() : 'Not yet'
  return <Localize language={language}><>
    <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR SECURITY DESK</div><h1>{getSiteText(language, 'homeTitle')}</h1><p className="welcome-copy">{getSiteText(language, 'homeDescription')}</p></div><div className="date-chip"><Activity size={14} /> PERSONAL WORKSPACE <span className="date-dot" /> ON-DEVICE TOOLS</div></div>
    <div className="overview-banner"><img className="hero-illustration" src="/bhashashield-security-hero.svg" alt="" aria-hidden="true" /><div className="banner-content"><span className="banner-kicker"><span className="live-dot" /> AWARENESS OVERVIEW</span><h2>Make the next click<br /><em>a conscious one.</em></h2><p>Built-in tools and practical guidance for safer everyday decisions.</p><button className="button button-primary" onClick={() => onNavigate('challenge')}>Start a scenario <ArrowRight size={15} /></button></div><div className="banner-index">01 <span>/</span> 04</div></div>
    <section className="progress-panel"><div className="progress-panel-heading"><div><div className="eyebrow">YOUR PRACTICE</div><h2>Training history</h2></div><span className={`storage-status ${storageAvailable ? '' : 'storage-warning'}`}><span />{storageAvailable ? 'SAVED ON THIS DEVICE' : 'LOCAL STORAGE UNAVAILABLE'}</span></div><div className="progress-body"><div className="progress-stats"><div><span>SCENARIOS COMPLETED</span><strong>{sessions.length}</strong></div><div><span>SAFER CHOICES</span><strong>{answered ? `${accuracy}%` : '—'}</strong></div><div><span>LAST PRACTICE</span><strong>{lastSession}</strong></div></div><div className="progress-history">{sessions.length ? <>{sessions.slice(0, 4).map((session) => <div className="history-row" key={session.completedAt}><span>{new Date(session.completedAt).toLocaleString()}</span><strong>{session.correct} / {session.total} safer choices</strong></div>)}</> : <p className="history-empty">Complete a scenario challenge to start a private training history on this device.</p>}</div></div><div className="progress-actions"><button className="text-action" onClick={() => void exportProgress('json')} disabled={!sessions.length}><Download size={14} /> Export JSON</button><button className="text-action" onClick={() => void exportProgress('csv')} disabled={!sessions.length}><Download size={14} /> Export CSV</button><button className="text-action clear-action" onClick={clearProgress} disabled={!sessions.length}><Trash2 size={14} /> Clear history</button><span>Only quiz summaries are saved. Pasted messages are never stored.</span></div></section>
    <div className="section-row"><div><div className="eyebrow">YOUR TOOLKIT</div><h2 className="subheading">Choose where to begin</h2></div><button className="text-action" onClick={() => onNavigate('learn')}>View all topics <ArrowRight size={14} /></button></div>
    <div className="module-grid">
      <ModuleCard language={language} index="01" icon={<Mail size={18} />} tone="cyan" title="Message inspector" description="Spot pressure tactics, suspicious links, and sender mismatches." meta="EMAIL · SMS" onClick={() => onNavigate('message')} />
      <ModuleCard language={language} index="02" icon={<Activity size={18} />} tone="rose" title="Call scam triage" description="Untangle coercive calls and find a safer next step." meta="IMPERSONATION" onClick={() => onNavigate('call')} />
      <ModuleCard language={language} index="03" icon={<Smartphone size={18} />} tone="amber" title="App permission audit" description="See when an app asks for more access than its job needs." meta="MOBILE SAFETY" onClick={() => onNavigate('apps')} />
      <ModuleCard language={language} index="04" icon={<ShieldAlert size={18} />} tone="cyan" title="Emergency matrix" description="Use a fast incident response checklist for calls, bank alerts, and device risk." meta="RECOVERY PLAN" onClick={() => onNavigate('matrix')} />
    </div>
    <div className="overview-lower">
      <div className="recent-panel"><div className="panel-heading"><div><div className="eyebrow">LEARN THE PATTERNS</div><h2>Three threats. Clearer signals.</h2></div><button className="icon-link" onClick={() => onNavigate('learn')} aria-label="Open learning hub"><ArrowUpRight size={17} /></button></div><div className="threat-list">
        <button className="threat-row" onClick={() => onNavigate('learn')}><span className="threat-icon threat-cyan"><Mail size={16} /></span><span className="threat-text"><strong>Phishing &amp; social engineering</strong><small>Deceptive senders, urgency, look-alike domains</small></span><span className="threat-count">01</span><ChevronRight size={15} /></button>
        <button className="threat-row" onClick={() => onNavigate('learn')}><span className="threat-icon threat-rose"><Activity size={16} /></span><span className="threat-text"><strong>Digital arrest &amp; call scams</strong><small>Authority impersonation and isolation tactics</small></span><span className="threat-count">02</span><ChevronRight size={15} /></button>
        <button className="threat-row" onClick={() => onNavigate('learn')}><span className="threat-icon threat-amber"><Smartphone size={16} /></span><span className="threat-text"><strong>Malicious apps &amp; sideloading</strong><small>Overreaching permissions and unsafe installs</small></span><span className="threat-count">03</span><ChevronRight size={15} /></button>
      </div></div>
      <aside className="quick-tip"><div className="tip-top"><span className="tip-symbol"><ShieldCheck size={17} /></span><span className="eyebrow">THE 10-SECOND RESET</span></div><h3>Stop.<br />Verify.<br /><span>Then act.</span></h3><p>Unexpected urgency is your cue to pause. Reach the organization through a number or address you already trust.</p><div className="tip-bottom"><span>GOOD HABIT</span><ArrowDownRight size={15} /></div></aside>
    </div>
  </></Localize>
}

function ModuleCard({ language, index, icon, tone, title, description, meta, onClick }: { language: LanguageCode; index: string; icon: React.ReactNode; tone: string; title: string; description: string; meta: string; onClick: () => void }) {
  return <Localize language={language}><button className={`module-card module-${tone}`} onClick={onClick}><div className="module-card-top"><span className="module-icon">{icon}</span><span className="module-index">{index} <ArrowUpRight size={14} /></span></div><div className="module-meta">{meta}</div><h3>{title}</h3><p>{description}</p><span className="module-open">Open tool <ArrowRight size={14} /></span></button></Localize>
}

function LocalAiReviewAction({ review, onAnalyze, disabled = false }: { review: LocalAiReview | null; onAnalyze: () => void; disabled?: boolean }) {
  return <div className="local-ai-review">
    <button className="button button-secondary ai-analyze-button" disabled={disabled} onClick={onAnalyze}><ScanLine size={14} />AI Analyze</button>
    {review && <div className={`ai-result ai-verdict-${review.verdict === 'Likely suspicious' ? 'danger' : review.verdict === 'Needs closer review' ? 'review' : 'clear'}`} aria-live="polite">
      <div className="ai-result-top"><strong>{review.verdict}</strong><span>CONFIDENCE: {review.confidence.toUpperCase()}</span></div>
      <p>{review.summary}</p>
      {review.observations.length > 0 && <ul>{review.observations.map((observation) => <li key={observation}>{observation}</li>)}</ul>}
      <div className="ai-next-action"><ShieldCheck size={14} /><p><strong>Next action:</strong> {review.nextAction}</p></div>
    </div>}
  </div>
}

function UrlScanner({ language, dictionary }: { language: LanguageCode; dictionary: ReturnType<typeof getDictionary> }) {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<ReturnType<typeof analyzeUrl> | null>(null)
  const [aiAnalysis, setAiAnalysis] = useState<WebsiteAiAnalysis | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const scan = () => {
    setAiAnalysis(null)
    setResult(analyzeUrl(value))
  }
  const runAiAnalysis = () => {
    if (!result) return
    setAiLoading(true)
    setAiAnalysis(null)
    window.setTimeout(() => {
      setAiAnalysis(analyzeWebsiteWithAi(result))
      setAiLoading(false)
    }, 450)
  }
  const listen = () => {
    const spoken = result
      ? `URL risk indicator score ${result.score} out of 100. ${result.signals.map((signal) => signal.title + '. ' + signal.detail).join('. ')}`
      : ''
    if (spoken && !speakInLanguage(spoken, language)) window.alert(dictionary.voiceUnavailable)
  }

  return <Localize language={language}><>
    <SectionHeading language={language} eyebrow="URL SCANNER / BUILT-IN ANALYSIS" title={getSiteText(language, 'urlTitle')} description={getSiteText(language, 'urlDescription')} />
    <div className="tool-panel url-scanner-panel">
      <div className="tool-panel-heading"><div className="tool-icon cyan-icon"><Link2 size={18} /></div><div><h2>Link analysis</h2><p>No page is opened and no API key is needed.</p></div><span className="local-tag"><span /> ON-DEVICE CLASSIFIER</span></div>
      <label className="field-label" htmlFor="url-input">WEB ADDRESS <span>HTTPS:// IS OPTIONAL</span></label>
      <div className="url-input-row"><input id="url-input" value={value} maxLength={MAX_URL_LENGTH} onChange={(event) => { setValue(event.target.value); setResult(null); setAiAnalysis(null) }} onKeyDown={(event) => { if (event.key === 'Enter') scan() }} placeholder="https://example.com/account" autoComplete="url" inputMode="url" /><button className="button button-primary" disabled={!value.trim()} onClick={scan}><ScanLine size={15} />{dictionary.analyze}</button></div>
      <p className="privacy-hint">The address is analyzed only in this browser. The page is never fetched, opened, or sent to a reputation service.</p>
    </div>
    {result &&     <div className="url-result tool-panel" aria-live="polite">
    {!result.normalizedUrl ? <div className="finding-item" role="alert"><span className="finding-mark"><AlertTriangle size={14} /></span><div><strong>{result.signals[0]?.title ?? 'Invalid URL'}</strong><p>{result.signals[0]?.detail}</p></div></div> : <>
      <div className="result-topline"><span className="eyebrow">LOCAL HEURISTIC ESTIMATE</span><RiskBadge language={language} level={result.level} /></div>
      <div className="score-block"><div className="score-number">{result.score}<span>/100</span></div><div className="score-copy"><strong>{result.level} risk indicators</strong><span>Pattern score, not a verdict or live reputation check</span></div><button className="text-action" onClick={listen}><Volume2 size={14} />{dictionary.listen}</button></div>
      <div className="score-bar"><span className={`score-fill risk-fill-${result.level.toLowerCase()}`} style={{ width: `${Math.max(result.score, 2)}%` }} /></div>
      <div className="finding-list">{result.signals.filter((signal) => signal.weight > 0).length ? result.signals.filter((signal) => signal.weight > 0).map((signal) => <div className="finding-item" key={signal.id}><span className="finding-mark"><AlertTriangle size={14} /></span><div><strong>{signal.title}</strong><p>{signal.detail}</p></div></div>) : <div className="no-findings"><CheckCircle2 size={16} /><span>No configured URL patterns matched. This does not establish that the site is safe.</span></div>}</div>
      <div className="ai-analysis-section">
        <div className="ai-analysis-heading">
          <div><span className="eyebrow">AI WEBSITE REVIEW</span><h3>Explain this result</h3></div>
          <button className="button button-secondary ai-analyze-button" disabled={aiLoading || !result.normalizedUrl} onClick={runAiAnalysis}><ScanLine size={14} />{aiLoading ? 'Analyzing...' : aiAnalysis ? 'Analyze again' : 'AI Analyze'}</button>
        </div>
        {aiLoading && <div className="ai-loading"><span /> Reviewing URL indicators on this device...</div>}
        {aiAnalysis && <div className={`ai-result ai-verdict-${aiAnalysis.verdict === 'Likely suspicious' ? 'danger' : aiAnalysis.verdict === 'Needs closer review' ? 'review' : 'clear'}`}>
          <div className="ai-result-top"><strong>{aiAnalysis.verdict}</strong><span>CONFIDENCE: {aiAnalysis.confidence.toUpperCase()}</span></div>
          <p>{aiAnalysis.summary}</p>
          {aiAnalysis.observations.length > 0 && <ul>{aiAnalysis.observations.map((observation) => <li key={observation}>{observation}</li>)}</ul>}
          <div className="ai-next-action"><ShieldCheck size={14} /><p><strong>Next action:</strong> {aiAnalysis.nextAction}</p></div>
        </div>}
      </div>
    </>}
    </div>}
    <div className="inspector-note"><TriangleAlert size={16} /><p><strong>A low score is not a safety guarantee.</strong> This tool does not fetch the page, inspect downloads, check a threat-intelligence database, or follow redirects. When unsure, visit the organization using its official app or a saved bookmark.</p></div>
  </></Localize>
}

function PasswordAudit({ language, dictionary }: { language: LanguageCode; dictionary: ReturnType<typeof getDictionary> }) {
  const [password, setPassword] = useState('')
  const [aiReview, setAiReview] = useState<LocalAiReview | null>(null)
  const estimate = estimatePassword(password)
  const crackTime = password ? estimateCrackTime(estimate.entropy) : '—'

  return <Localize language={language}><>
    <SectionHeading language={language} eyebrow="PASSWORD AUDIT / ZERO STORAGE" title={getSiteText(language, 'passwordTitle')} description={getSiteText(language, 'passwordDescription')} />
    <section className="tool-panel password-panel">
      <div className="tool-panel-heading"><div className="tool-icon cyan-icon"><KeyRound size={18} /></div><div><h2>{dictionary.password}</h2><p>{dictionary.passwordPrivacy}</p></div><span className="local-tag"><span /> 0 BYTES PLAINTEXT SENT</span></div>
      <label className="field-label" htmlFor="password-input">PASSWORD <span>INPUT IS NEVER SAVED</span></label>
      <div className="url-input-row"><input id="password-input" type="password" maxLength={MAX_PASSWORD_LENGTH} autoComplete="new-password" value={password} onChange={(event) => { setPassword(event.target.value); setAiReview(null) }} placeholder="Type a password to audit locally" /><button className="button button-secondary" disabled={!password} onClick={() => { setPassword(''); setAiReview(null) }}>Clear</button></div>
      <div className="password-stats"><div><span>ESTIMATED ENTROPY</span><strong>{password ? `${estimate.entropy} bits` : '—'}</strong></div><div><span>THEORETICAL GUESS TIME</span><strong>{crackTime}</strong></div><div><span>BREACH DATA</span><strong>Not queried</strong></div></div>
      <p className="privacy-hint">{localizeText(language, 'Observed Shannon entropy:')} {password ? `${estimate.shannon.toFixed(2)} ${localizeText(language, 'bits per character')}` : '—'}. {localizeText(language, 'Crack time assumes 10 billion guesses per second and is only a rough offline-attack illustration.')}</p>
      {estimate.signals.length > 0 && <div className="finding-list">{estimate.signals.map((signal) => <div className="finding-item" key={signal}><span className="finding-mark"><AlertTriangle size={14} /></span><div><strong>{signal}</strong><p>Consider a long, unique passphrase stored in a reputable password manager.</p></div></div>)}</div>}
      {password && <LocalAiReviewAction review={aiReview} onAnalyze={() => setAiReview(analyzePasswordWithAi(estimate))} />}
    </section>
  </></Localize>
}

function Learn({ language, openLesson, setOpenLesson, onNavigate }: { language: LanguageCode; openLesson: string | null; setOpenLesson: (id: string | null) => void; onNavigate: (view: ViewId) => void }) {
  const lessons = [
    { id: 'phishing', number: '01', icon: <Mail size={19} />, tone: 'cyan', title: 'Phishing & social engineering', summary: 'A convincing message can still be a trap. Read the sender, the ask, and the destination separately.', tags: ['EMAIL SPOOFING', 'HOMOGRAPH DOMAINS', 'URGENCY TACTICS'], points: ['Check the full sender address, not just its display name. Small spelling changes and unrelated domains are strong clues.', 'A look-alike domain may swap similar characters or use a subdomain to borrow a trusted brand’s appearance. Read from the rightmost domain label toward the left.', 'Unexpected urgency is designed to make verification feel costly. Open the service from a bookmark or type its known address instead of following a message link.'] },
    { id: 'calls', number: '02', icon: <Activity size={19} />, tone: 'rose', title: 'Digital arrest & telecom scams', summary: 'Scammers borrow authority, isolate you, and manufacture a crisis to keep you from checking the story.', tags: ['AUTHORITY IMPERSONATION', 'VIDEO CALL PRESSURE', 'PAYMENT COERCION'], points: ['A video call, uniform, caller ID, or official-sounding language does not authenticate the person on the other end.', 'Real investigations are not resolved through gift cards, crypto, UPI transfers, or “safe account” payments. Do not disclose codes or identity documents.', 'End the call. Contact the named agency using a number from its official website or another trusted document. Ask someone you trust to stay with you.'] },
    { id: 'apps', number: '03', icon: <Smartphone size={19} />, tone: 'amber', title: 'Malicious apps & sideloading', summary: 'A simple utility should not need powerful access to messages, notifications, or your whole screen.', tags: ['ACCESSIBILITY ABUSE', 'SMS INTERCEPTION', 'SIDELOADING'], points: ['Accessibility access can read screen content and automate taps across apps. Grant it only to an app whose core purpose clearly requires it.', 'SMS and notification access can expose one-time codes and private conversations. A flashlight or wallpaper app has no credible need for them.', 'Sideloading skips some store protections. Prefer reputable app stores, review the developer, and remove apps you do not recognize.'] },
  ]
  return <Localize language={language}><>
    <SectionHeading language={language} eyebrow="AWARENESS HUB / FIELD GUIDE" title={getSiteText(language, 'learnTitle')} description={getSiteText(language, 'learnDescription')} />
    <div className="learn-intro"><div className="learn-intro-icon"><BookOpen size={19} /></div><div><strong>Three common entry points</strong><p>Each guide breaks down the tactic, the signal to notice, and what you can do next.</p></div><span className="learn-read-time">3 GUIDES <span>·</span> 5 MIN READ</span></div>
    <div className="lesson-list">{lessons.map((lesson) => <article className={`lesson-card lesson-${lesson.tone}`} key={lesson.id}>
      <div className="lesson-main"><div className="lesson-icon">{lesson.icon}</div><div className="lesson-content"><div className="lesson-number">FIELD NOTE {lesson.number}</div><h2>{lesson.title}</h2><p>{lesson.summary}</p><div className="lesson-tags">{lesson.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></div><button className="icon-button lesson-toggle" aria-expanded={openLesson === lesson.id} aria-controls={`lesson-detail-${lesson.id}`} onClick={() => setOpenLesson(openLesson === lesson.id ? null : lesson.id)} aria-label={openLesson === lesson.id ? 'Collapse guide' : 'Expand guide'}>{openLesson === lesson.id ? <X size={17} /> : <ChevronDown size={17} />}</button></div>
      {openLesson === lesson.id && <div id={`lesson-detail-${lesson.id}`} className="lesson-detail"><div className="lesson-detail-label">WHAT TO NOTICE</div><ol>{lesson.points.map((point, index) => <li key={point}><span>{String(index + 1).padStart(2, '0')}</span><p>{point}</p></li>)}</ol><button className="text-action" onClick={() => onNavigate(lesson.id === 'phishing' ? 'message' : lesson.id === 'calls' ? 'call' : 'apps')}>Practice this skill <ArrowRight size={14} /></button></div>}
    </article>)}</div>
    <div className="learn-disclaimer"><ShieldCheck size={15} /><span>For a real incident, contact your organization’s security team or local authorities through independently verified channels.</span></div>
  </></Localize>
}

function MessageInspector({ message, setMessage, analysis, analysisError, runAnalysis, loadExample, language, dictionary }: { message: string; setMessage: (value: string) => void; analysis: MessageAnalysis | null; analysisError: string | null; runAnalysis: () => void; loadExample: () => void; language: LanguageCode; dictionary: ReturnType<typeof getDictionary> }) {
  const [aiReview, setAiReview] = useState<LocalAiReview | null>(null)
  return <Localize language={language}><>
    <SectionHeading language={language} eyebrow="INSPECTOR / MESSAGE TRIAGE" title={getSiteText(language, 'messageTitle')} description={getSiteText(language, 'messageDescription')} />
    <div className="inspector-layout"><section className="tool-panel message-panel"><div className="tool-panel-heading"><div className="tool-icon cyan-icon"><Mail size={18} /></div><div><h2>Message inspector</h2><p>Paste the message text or email headers below.</p></div><span className="local-tag"><span /> LOCAL ONLY</span></div>
      <label className="field-label" htmlFor="message-input">MESSAGE CONTENT <span>TEXT STAYS IN YOUR BROWSER</span></label><textarea id="message-input" value={message} maxLength={MAX_MESSAGE_LENGTH} onChange={(event) => { setMessage(event.target.value); setAiReview(null) }} placeholder={'Paste a suspicious email, SMS, or email header…\n\nTip: include the From: line and any URLs for a more useful check.'} />
      <div className="input-footer"><span>{message.length} CHARACTERS <span className="footer-separator">·</span> NO FILES OR LINKS OPENED</span><button className="text-action" onClick={() => { loadExample(); setAiReview(null) }}><Copy size={13} /> Load demo</button></div>
      <button className="button button-primary analyze-button" onClick={() => { setAiReview(null); runAnalysis() }} disabled={!message.trim()}><ScanLine size={16} /> Analyze message <ArrowRight size={14} /></button>
    </section>
    <section className={`result-panel ${analysis ? 'has-result' : ''}`} aria-live="polite">{analysisError ? <div className="inline-error" role="alert">{analysisError}</div> : analysis ? <><AnalysisResult analysis={analysis} language={language} dictionary={dictionary} /><LocalAiReviewAction review={aiReview} onAnalyze={() => setAiReview(analyzeMessageWithAi(analysis))} /></> : <div className="empty-result"><div className="empty-radar"><Radar size={32} strokeWidth={1.2} /></div><span className="eyebrow">AWAITING INPUT</span><h2>Your analysis<br />will appear here.</h2><p>We check the text for pressure tactics, suspicious URLs, and sender mismatches.</p><div className="result-foot"><LockKeyhole size={13} /> No external sandbox used</div></div>}</section></div>
    <div className="inspector-note"><TriangleAlert size={16} /><p><strong>A clean result does not mean a message is safe.</strong> This educational tool checks a small set of text patterns and cannot verify senders, links, or attachments.</p></div>
  </></Localize>
}

function AnalysisResult({ analysis, language, dictionary }: { analysis: MessageAnalysis; language: LanguageCode; dictionary: ReturnType<typeof getDictionary> }) {
  const spoken = `${analysis.level} risk indicators found. ${analysis.findings.map((finding) => `${finding.title}. ${finding.detail}`).join('. ')}. ${analysis.recommendation}`
  return <Localize language={language}><div className="analysis-result"><div className="result-topline"><span className="eyebrow">LOCAL HEURISTIC RESULT</span><RiskBadge language={language} level={analysis.level} /></div><div className="score-block"><div className="score-number">{analysis.score}<span>/100</span></div><div className="score-copy"><strong>{analysis.level === 'Low' ? 'Few signals found' : `${analysis.level} risk signals found`}</strong><span>Rule-based indicator, not a verdict</span></div></div><div className="score-bar"><span className={`score-fill risk-fill-${analysis.level.toLowerCase()}`} style={{ width: `${Math.max(analysis.score, 2)}%` }} /></div><div className="findings-heading"><strong>Signals detected</strong><span>{analysis.findings.length} {analysis.findings.length === 1 ? 'FINDING' : 'FINDINGS'}</span></div>
    {analysis.findings.length ? <div className="finding-list">{analysis.findings.map((finding) => <div className="finding-item" key={finding.title}><span className="finding-mark"><AlertTriangle size={14} /></span><div><strong>{finding.title}</strong><p>{finding.detail}</p></div><span className="finding-points">+{finding.points}</span></div>)}</div> : <div className="no-findings"><CheckCircle2 size={16} /><span>No configured red flags matched this text.</span></div>}
    <div className="recommendation"><div className="recommendation-title"><ShieldCheck size={15} /> SAFER NEXT STEP</div><p>{analysis.recommendation}</p></div>
    <button className="text-action" onClick={() => { if (!speakInLanguage(spoken, language)) window.alert(dictionary.voiceUnavailable) }}><Volume2 size={14} />{dictionary.listen}</button>
  </div></Localize>
}

function CallTriage({ language, selectedClaims, toggleClaim }: { language: LanguageCode; selectedClaims: string[]; toggleClaim: (id: string) => void }) {
  const [transcript, setTranscript] = useState('')
  const [aiReview, setAiReview] = useState<LocalAiReview | null>(null)
  const toggleClaimAndClearReview = (id: string) => {
    setAiReview(null)
    toggleClaim(id)
  }
  const patterns: Record<string, RegExp> = {
    authority: /\b(?:cbi|trai|rbi|police|customs|cyber cell|digital arrest)\b/i,
    payment: /\b(?:upi|transfer|gift card|crypto|safe account|wire transfer)\b/i,
    secrecy: /\b(?:don't tell|do not tell|keep.*secret|stay on the call|do not hang up|don't hang up)\b/i,
    codes: /\b(?:otp|one.time password|upi pin|cvv|password|verification code)\b/i,
    voice: /\b(?:voice clone|ai voice|deepfake|sounds different|can't call back)\b/i,
  }
  const detected = Object.entries(patterns).filter(([, pattern]) => pattern.test(transcript)).map(([id]) => id)
  const activeSignals = [...new Set([...selectedClaims, ...detected])]
  const score = Math.min(100, activeSignals.reduce((total, id) => total + (id === 'codes' ? 28 : id === 'payment' || id === 'authority' ? 24 : id === 'secrecy' || id === 'voice' ? 18 : 8), 0))
  const level: RiskLevel = score >= 76 ? 'Critical' : score >= 51 ? 'High' : score >= 26 ? 'Medium' : 'Low'
  const elevated = score >= 51
  return <Localize language={language}><>
    <SectionHeading language={language} eyebrow="TRIAGE / CALL & VIDEO SCAMS" title={getSiteText(language, 'callTitle')} description={getSiteText(language, 'callDescription')} />
    <div className="call-layout"><section className="tool-panel call-panel">    <div className="tool-panel-heading"><div className="tool-icon rose-icon"><Activity size={18} /></div><div><h2>What did they claim?</h2><p>Select all statements that match the call.</p></div><span className="scenario-id">LOCAL TRIAGE</span></div>
    <div className="claim-list">{claims.map((claim) => <button key={claim.id} type="button" aria-pressed={selectedClaims.includes(claim.id)} className={`claim-option ${selectedClaims.includes(claim.id) ? 'selected' : ''}`} onClick={() => toggleClaimAndClearReview(claim.id)}><span className="custom-check">{selectedClaims.includes(claim.id) && <Check size={13} />}</span><span className="claim-copy"><strong>{claim.label}</strong><small>{claim.detail}</small></span><ChevronRight size={15} /></button>)}</div>
    <label className="field-label transcript-label" htmlFor="call-transcript">TRANSCRIPT PATTERN MATCHER <span>OPTIONAL · LOCAL ONLY</span></label><textarea id="call-transcript" maxLength={5000} value={transcript} onChange={(event) => { setTranscript(event.target.value); setAiReview(null) }} placeholder="Enter a few words you heard, such as a demand to transfer money or share an OTP." />
      {detected.length > 0 && <p className="privacy-hint">Matched transcript patterns: {detected.join(', ')}.</p>}
      <div className="call-script"><div className="script-label"><span className="script-pulse" /> ON-DEVICE CALL RISK SIGNALS</div><p>Risk is based on selected tactics and text patterns. Audio is not captured, recorded, or analyzed.</p><span className="script-time">{activeSignals.length} SIGNALS <span>·</span> NO AUDIO ACCESS</span></div>
    </section><section className="call-result">    <div className="call-verdict"><div className="verdict-icon"><ShieldAlert size={21} /></div><div><span className="eyebrow">{localizeText(language, 'TRIAGE ASSESSMENT')} · {score}/100</span><h2>{elevated ? 'Treat this as suspicious.' : 'Pause and verify independently.'}</h2></div></div><RiskBadge language={language} level={level} /><p className="verdict-copy">{elevated ? 'These claims match common coercion tactics. No legitimate official should demand a secret transfer or prevent you from ending a call.' : 'A caller’s identity is not proven by caller ID, video, or an official-sounding script. Take time to verify before acting.'}</p>
      <LocalAiReviewAction review={aiReview} onAnalyze={() => setAiReview(analyzeCallWithAi(level, activeSignals.map((id) => claims.find((claim) => claim.id === id)?.label ?? id)))} />
      <div className="protocol-heading"><ClipboardCheck size={15} /> IMMEDIATE PROTOCOL</div><ol className="protocol-list"><li><span>01</span><p><strong>End the call.</strong> Do not argue, transfer funds, share codes, or install an app.</p></li><li><span>02</span><p><strong>Find a trusted channel.</strong> Use a number from the agency’s official website or known paperwork, not caller-provided details.</p></li><li><span>03</span><p><strong>Bring in someone you trust.</strong> If money or personal data was shared, contact your bank and local authorities promptly.</p></li></ol>
      <div className="hotline-note"><Globe2 size={15} /><p><strong>Need an official contact?</strong><br />Search your government or agency’s official website directly. For financial cyber fraud in India, call 1930 and report at cybercrime.gov.in.</p></div>
    </section></div>
    <div className="inspector-note"><CircleHelp size={16} /><p><strong>Already on a call?</strong> You can hang up. A real official will allow you to independently verify their identity through a published channel.</p></div>
  </></Localize>
}

function PermissionAudit({ language, permissions, togglePermission, summary }: { language: LanguageCode; permissions: string[]; togglePermission: (id: string) => void; summary: ReturnType<typeof permissionRisk> }) {
  const [appName, setAppName] = useState('')
  const [aiReview, setAiReview] = useState<LocalAiReview | null>(null)
  const togglePermissionAndClearReview = (id: string) => {
    setAiReview(null)
    togglePermission(id)
  }
  return <Localize language={language}><>
    <SectionHeading language={language} eyebrow="APP AUDIT / PERMISSION CHECKER" title={getSiteText(language, 'permissionsTitle')} description={getSiteText(language, 'permissionsDescription')} />
    <div className="permission-layout"><section className="tool-panel permission-panel"><div className="tool-panel-heading"><div className="tool-icon amber-icon"><Smartphone size={18} /></div><div><h2>Permission profile</h2><label className="app-name-field">App name<input maxLength={120} value={appName} onChange={(event) => setAppName(event.target.value)} placeholder="Optional" /></label></div><span className="scenario-id">USER PROFILE</span></div><div className="permission-warning"><AlertTriangle size={16} /><span>Compare each requested permission with the app’s actual purpose. This checklist does not read device permissions.</span></div>
      <div className="permission-list">{appPermissions.map((permission) => <label key={permission.id} className={`permission-row ${permissions.includes(permission.id) ? 'permission-selected' : ''}`}><span className={`permission-symbol permission-${permission.id}`}>{permission.id === 'accessibility' ? <ScanLine size={16} /> : permission.id === 'sms' ? <Mail size={16} /> : permission.id === 'contacts' ? <Activity size={16} /> : permission.id === 'install' ? <ArrowDownRight size={16} /> : permission.id === 'camera' ? <Fingerprint size={16} /> : permission.id === 'location' ? <Globe2 size={16} /> : permission.id === 'overlay' ? <Layers size={16} /> : <Activity size={16} />}</span><span className="permission-copy"><strong>{permission.label}</strong><small>{permission.purpose}</small></span><input type="checkbox" checked={permissions.includes(permission.id)} onChange={() => togglePermissionAndClearReview(permission.id)} /><span className="toggle-track" /></label>)}</div>
      <div className="permission-foot"><span><LockKeyhole size={13} /> USER-DEFINED PROFILE · NO DEVICE ACCESS</span><button className="text-action" onClick={() => { for (const id of permissions) togglePermissionAndClearReview(id) }}><RotateCcw size={13} /> Clear selection</button></div>
    </section><section className="permission-result"><div className="permission-score-head"><div><span className="eyebrow">COMBINATION RISK</span><h2>{summary.level} concern</h2>{appName.trim() && <p>Assessment for {appName.trim()}</p>}</div><RiskBadge language={language} level={summary.level} /></div><div className="permission-score"><span>{summary.score}</span><span>/100</span><div className="score-bar"><span className={`score-fill risk-fill-${summary.level.toLowerCase()}`} style={{ width: `${Math.max(summary.score, 2)}%` }} /></div></div><div className="matrix-heading"><strong>Risk signals in this profile</strong><span>{permissions.length} ACTIVE</span></div>
      <div className="matrix-list">{permissions.length === 0 ? <div className="matrix-empty"><CheckCircle2 size={16} /> No permissions selected.</div> : appPermissions.filter((item) => permissions.includes(item.id)).map((permission) => <div className="matrix-row" key={permission.id}><span className="matrix-risk-dot" /><div><strong>{permission.label}</strong><p>{permission.purpose}</p></div></div>)}</div>
      {summary.hasSensitivePair && <div className="combo-alert"><TriangleAlert size={15} /><p><strong>High-risk combination:</strong> Accessibility plus SMS or notification access can expose codes and automate actions.</p></div>}
      {summary.hasInstallChain && <div className="combo-alert"><TriangleAlert size={15} /><p><strong>Install chain detected:</strong> Unknown-app installation plus Accessibility can enable additional software and hands-free control.</p></div>}
      {summary.hasOverlayChain && <div className="combo-alert"><TriangleAlert size={15} /><p><strong>Overlay risk combination:</strong> Unknown-app installation plus display-over-other-apps can support deceptive screens and credential capture.</p></div>}
      <div className="recommendation permission-recommendation"><div className="recommendation-title"><ShieldCheck size={15} /> BEFORE YOU APPROVE</div><p>Ask whether each permission is essential to the app’s core feature. Deny unrelated access, verify the developer, and uninstall apps you do not trust.</p></div>
      <LocalAiReviewAction review={aiReview} onAnalyze={() => setAiReview(analyzePermissionsWithAi(summary, appPermissions.filter((permission) => permissions.includes(permission.id))))} />
    </section></div>
    <div className="inspector-note"><TriangleAlert size={16} /><p><strong>Permissions are context-dependent.</strong> A high score is a prompt to review, not a malware verdict. This checker does not inspect installed apps or your device.</p></div>
  </></Localize>
}

function EmergencyMatrix({ language, dictionary }: { language: LanguageCode; dictionary: ReturnType<typeof getDictionary> }) {
  const [checked, setChecked] = useState<boolean[]>([])
  const [incident, setIncident] = useState({ bank: '', transaction: '', amount: '', time: '', contact: '' })
  const [copied, setCopied] = useState(false)
  const steps = [
    {
      phase: '0-5 min',
      title: 'Freeze the situation',
      detail: 'Stop the call, do not share OTPs, passwords, or device access, and avoid installing any app or paying any fee the caller demands.',
      tone: 'rose',
    },
    {
      phase: '5-15 min',
      title: 'Verify through a trusted channel',
      detail: 'Use the official number from your bank app, website, or existing account statement. Do not trust numbers the caller provides.',
      tone: 'amber',
    },
    {
      phase: '15-30 min',
      title: 'Lock critical accounts',
      detail: 'Contact your bank or payment provider immediately, ask them to flag suspicious activity, and block cards, wallets, or UPI access if any details were shared.',
      tone: 'cyan',
    },
    {
      phase: '30-60 min',
      title: 'Check your device and accounts',
      detail: 'Review app permissions, remove unknown apps, and look for unfamiliar sign-ins, SMS code notifications, or app installs you did not approve.',
      tone: 'green',
    },
  ]

  const checklist = [
    'Call your bank using its official app/number; ask to freeze affected accounts, cards, and UPI.',
    'Call 1930 promptly to report financial cyber fraud; also file details at cybercrime.gov.in.',
    'Contact the payment app/bank with the UTR or transaction reference and request a dispute/hold.',
    'Change compromised passwords from a clean device; revoke unknown sessions and app access.',
    'Keep screenshots, message headers, phone numbers, URLs, and transaction records for the report.',
  ]
  const toggleChecklist = (index: number) => setChecked((previous) => {
    const next = [...previous]
    next[index] = !next[index]
    return next
  })
  const report = [
    localizeText(language, 'Cyber financial fraud incident report'),
    `${localizeText(language, 'Bank:')} ${incident.bank || localizeText(language, '[Bank name]')}`,
    `${localizeText(language, 'UTR / Transaction ID:')} ${incident.transaction || localizeText(language, '[Transaction ID]')}`,
    `${localizeText(language, 'Amount:')} ${incident.amount || localizeText(language, '[Amount]')}`,
    `${localizeText(language, 'Incident time:')} ${incident.time || localizeText(language, '[Date and time]')}`,
    `${localizeText(language, 'Scammer UPI / phone / URL:')} ${incident.contact || localizeText(language, '[Identifier]')}`,
  ].join('\n')
  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.alert('Clipboard access is unavailable. Select and copy the report text manually.')
    }
  }

  return <Localize language={language}><>
    <SectionHeading language={language} eyebrow="EMERGENCY RESPONSE / INDIA" title={getSiteText(language, 'emergencyTitle')} description={getSiteText(language, 'emergencyDescription')} />
    <div className="emergency-actions"><a className="button button-emergency" href="tel:1930"><Activity size={16} /> Call 1930</a><a className="button button-secondary" href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer"><Globe2 size={15} /> cybercrime.gov.in</a><button className="text-action" onClick={() => { if (!speakInLanguage(steps.map((step) => `${step.phase}. ${step.title}. ${step.detail}`).join('. '), language)) window.alert(dictionary.voiceUnavailable) }}><Volume2 size={14} />{dictionary.listen}</button></div>
    <div className="matrix-layout">
      <section className="tool-panel matrix-panel">
        <div className="tool-panel-heading">
          <div className="tool-icon rose-icon"><ShieldAlert size={18} /></div>
          <div>
            <h2>Incident response map</h2>
            <p>Use this order to reduce harm and protect your accounts.</p>
          </div>
          <span className="scenario-id">LOCAL RECOVERY</span>
        </div>

        <div className="matrix-grid">
          {steps.map((step) => (
            <div key={step.title} className={`matrix-card matrix-${step.tone}`}>
              <div className="matrix-card-top">
                <span className="matrix-phase">{step.phase}</span>
                <span className="matrix-dot" />
              </div>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <aside className="call-result matrix-contact-panel">
        <div className="call-verdict">
          <div className="verdict-icon"><Globe2 size={21} /></div>
          <div>
            <span className="eyebrow">CONTACTS TO VERIFY</span>
            <h2>Use trusted channels.</h2>
          </div>
        </div>

        <div className="contact-list">
          <div className="contact-item"><span className="contact-label">National Cyber Crime Helpline</span><strong>1930</strong><small>Call promptly for financial cyber fraud. Use the official cybercrime portal to submit the report.</small></div>
          <div className="contact-item"><span className="contact-label">Report online</span><strong>cybercrime.gov.in</strong><small>Preserve the acknowledgement number and transaction details.</small></div>
          <div className="contact-item"><span className="contact-label">Bank / payment provider</span><strong>Use the official app or the number printed on your card.</strong><small>Ask about freezing, dispute, and reversal options.</small></div>
        </div>
      </aside>
    </div>

    <section className="tool-panel emergency-checklist">
      <div className="tool-panel-heading"><div className="tool-icon rose-icon"><ClipboardCheck size={18} /></div><div><h2>Golden-hour checklist</h2><p>Progress is stored only in this browser on this device.</p></div></div>
      {checklist.map((item, index) => <label className="checklist-item" key={item}><input type="checkbox" checked={checked[index] ?? false} onChange={() => toggleChecklist(index)} /><span>{item}</span></label>)}
      <div className="report-builder"><h3>Incident report builder</h3><div className="report-fields">
        <label>Bank<input maxLength={120} value={incident.bank} onChange={(event) => setIncident({ ...incident, bank: event.target.value })} /></label>
        <label>UTR / Transaction ID<input maxLength={200} value={incident.transaction} onChange={(event) => setIncident({ ...incident, transaction: event.target.value })} /></label>
        <label>Amount<input maxLength={40} value={incident.amount} onChange={(event) => setIncident({ ...incident, amount: event.target.value })} /></label>
        <label>Date and time<input type="datetime-local" value={incident.time} onChange={(event) => setIncident({ ...incident, time: event.target.value })} /></label>
        <label className="report-wide">Scammer UPI / phone / URL<input maxLength={2048} value={incident.contact} onChange={(event) => setIncident({ ...incident, contact: event.target.value })} /></label>
      </div><pre className="report-preview">{report}</pre><button className="button button-primary" onClick={() => void copyReport()}><Copy size={14} />{copied ? 'Copied' : 'Copy incident report'}</button><p className="privacy-hint">Report details are not sent or saved by this page. Paste them only into official reporting channels.</p></div>
    </section>
    <div className="inspector-note">
      <ClipboardCheck size={16} />
      <p><strong>Important:</strong> If money, OTPs, or IDs were shared, contact your bank, payment provider, and the relevant official cybercrime authority as quickly as possible.</p>
    </div>
  </></Localize>
}

function ScenarioLab({ language, randomizedQuestion, questionIndex, answer, score, complete, setAnswer, next, restart }: { language: LanguageCode; randomizedQuestion: { answers: string[]; correct: number }; questionIndex: number; answer: number | null; score: number; complete: boolean; setAnswer: (index: number) => void; next: () => void; restart: () => void }) {
  const question = quizQuestions[questionIndex]
  return <Localize language={language}><>
    <SectionHeading language={language} eyebrow="SCENARIO LAB / PRACTICE" title={getSiteText(language, 'scenariosTitle')} description={getSiteText(language, 'scenariosDescription')} />
    <div className="quiz-shell">
      {complete ? (
        <div className="quiz-complete">
          <div className="complete-mark"><BadgeCheck size={29} /></div>
          <span className="eyebrow">SESSION COMPLETE</span>
          <h2>{score === quizQuestions.length ? 'Nicely spotted.' : 'Good practice.'}</h2>
          <p>{localizeText(language, `You identified ${score} of ${quizQuestions.length} safer responses. The explanations are the useful part; take them into the next unexpected message.`)}</p>
          <div className="complete-score"><strong>{String(score).padStart(2, '0')}<span> / {quizQuestions.length}</span></strong><span>SAFER CHOICES</span></div>
          <button className="button button-primary" onClick={restart}><RotateCcw size={15} /> Run it again</button>
        </div>
      ) : (
        <div className="quiz-active">
          <div className="quiz-top"><div className="quiz-progress-label"><span className="eyebrow">{question.type}</span><span>SCENARIO <strong>0{questionIndex + 1}</strong> <span className="quiz-muted">/ 0{quizQuestions.length}</span></span></div><div className="quiz-progress"><span style={{ width: `${((questionIndex + 1) / quizQuestions.length) * 100}%` }} /></div></div>
          <div className="quiz-body">
            <div className="quiz-context"><div className="quiz-context-icon">{question.type.includes('EMAIL') ? <Mail size={18} /> : question.type.includes('PHONE') ? <Activity size={18} /> : <Smartphone size={18} />}</div><div><span className="eyebrow">INCOMING {question.type.split(' / ')[0]}</span><h2>{question.title}</h2></div></div>
            <div className="scenario-message"><span className="scenario-message-label"><span className="live-dot" /> PRACTICE MESSAGE</span><p>{question.message}</p><span className="scenario-sender">UNVERIFIED SENDER <span>·</span> EXAMPLE</span></div>
            <div className="answer-label">WHAT WOULD YOU DO?</div>
            <div className="answer-options">{randomizedQuestion.answers.map((choice, index) => <button key={choice} className={`answer-option ${answer !== null && index === randomizedQuestion.correct ? 'answer-correct' : ''} ${answer === index && index !== randomizedQuestion.correct ? 'answer-wrong' : ''}`} disabled={answer !== null} onClick={() => setAnswer(index)}><span className="answer-letter">{String.fromCharCode(65 + index)}</span><span>{choice}</span>{answer !== null && index === randomizedQuestion.correct && <CheckCircle2 size={17} />}{answer === index && index !== randomizedQuestion.correct && <X size={17} />}</button>)}</div>
            {answer !== null && <div className={`quiz-feedback ${answer === randomizedQuestion.correct ? 'feedback-correct' : 'feedback-wrong'}`}><span>{answer === randomizedQuestion.correct ? <CheckCircle2 size={17} /> : <TriangleAlert size={17} />}</span><div><strong>{answer === randomizedQuestion.correct ? 'That’s the safer move.' : 'Here’s the safer move.'}</strong><p>{question.explanation}</p></div></div>}
            <div className="quiz-bottom"><span><ShieldCheck size={14} /> PRACTICE CASES · EDUCATIONAL</span><button className="button button-primary" disabled={answer === null} onClick={next}>{questionIndex === quizQuestions.length - 1 ? 'See results' : 'Next scenario'} <ArrowRight size={14} /></button></div>
          </div>
        </div>
      )}
    </div>
    <div className="quiz-privacy"><LockKeyhole size={14} /><span>Your choices stay in this tab. No account, tracking, or external scoring.</span></div>
  </></Localize>
}

export default App