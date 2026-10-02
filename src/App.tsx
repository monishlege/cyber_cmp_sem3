import { useEffect, useState } from 'react'
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck,
  BookOpen, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  Copy, Download, Fingerprint, Gauge, Globe2, LockKeyhole, Mail, Moon, Radar,
  RotateCcw, ScanLine, Shield, ShieldAlert, ShieldCheck, Smartphone, Sun, TriangleAlert,
  Trash2, X,
} from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { analyzeMessage, appPermissions, permissionRisk, type MessageAnalysis, type RiskLevel } from './lib/security'
import { exportLocalProfile, readLocalProfile, writeLocalProfile, type TrainingSession } from './lib/storage'

type ViewId = 'overview' | 'learn' | 'message' | 'call' | 'apps' | 'matrix' | 'challenge'

const navigation: { id: ViewId; label: string; icon: typeof Shield }[] = [
  { id: 'overview', label: 'Overview', icon: Gauge },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'message', label: 'Message inspector', icon: Mail },
  { id: 'call', label: 'Call triage', icon: Activity },
  { id: 'apps', label: 'App permissions', icon: Smartphone },
  { id: 'matrix', label: 'Emergency matrix', icon: ShieldAlert },
  { id: 'challenge', label: 'Scenario lab', icon: Fingerprint },
]

const quizQuestions = [
  {
    type: 'EMAIL / PHISHING',
    title: 'A delivery fee is due in 30 minutes.',
    message: 'Your parcel is on hold. Pay $1.42 now to avoid return: bit.ly/parcel-release',
    answers: ['Open the link and check out', 'Visit the carrier site using its known address', 'Reply and ask for a tracking number'],
    correct: 1,
    explanation: 'The shortened link hides its destination and the deadline pressures you. Navigate independently to the carrier’s official site instead.',
  },
  {
    type: 'PHONE / IMPERSONATION',
    title: 'A caller says a warrant will be issued unless you pay.',
    message: 'They insist you stay on a video call and transfer money to “clear your name.”',
    answers: ['Stay on the call and follow instructions', 'Hang up and verify using an official number you find independently', 'Share your ID so they can check your record'],
    correct: 1,
    explanation: 'Real authorities do not resolve warrants through urgent transfers or keep you on a video call. End contact and verify through a trusted official channel.',
  },
  {
    type: 'MOBILE / PERMISSIONS',
    title: 'A flashlight app asks for SMS and Accessibility access.',
    message: 'The app says the permissions are required to “improve battery performance.”',
    answers: ['Grant access; it may need them in the background', 'Deny access and choose a reputable alternative', 'Grant SMS only, then decide later'],
    correct: 1,
    explanation: 'Those capabilities are unrelated to a flashlight and could expose messages or control the screen. Deny, uninstall if needed, and use a trusted source.',
  },
]

const claims = [
  { id: 'package', label: 'A confiscated package or customs fee', detail: 'Unexpected delivery-fee demands are a common pretext.' },
  { id: 'authority', label: 'A police or government video call', detail: 'Officials do not conduct arrests or investigations over improvised video calls.' },
  { id: 'payment', label: 'Immediate payment by transfer, UPI, or gift card', detail: 'Urgent, hard-to-reverse payments are a major warning sign.' },
  { id: 'secrecy', label: 'Instructions to stay on the call or keep it secret', detail: 'Isolation prevents you from checking the story with someone you trust.' },
]

function RiskBadge({ level }: { level: RiskLevel }) {
  return <span className={`risk-badge risk-${level.toLowerCase()}`}><span className="risk-dot" />{level} risk</span>
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="section-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>
}

function App() {
  const [activeView, setActiveView] = useState<ViewId>('overview')
  const [lightMode, setLightMode] = useState(() => readLocalProfile().lightMode)
  const [trainingSessions, setTrainingSessions] = useState<TrainingSession[]>(() => readLocalProfile().sessions)
  const [storageAvailable, setStorageAvailable] = useState(true)
  const [message, setMessage] = useState('')
  const [analysis, setAnalysis] = useState<MessageAnalysis | null>(null)
  const [scanning, setScanning] = useState(false)
  const [openLesson, setOpenLesson] = useState<string | null>(null)
  const [selectedClaims, setSelectedClaims] = useState<string[]>(['package', 'payment'])
  const [permissions, setPermissions] = useState<string[]>(['accessibility', 'sms', 'contacts'])
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [quizComplete, setQuizComplete] = useState(false)

  useEffect(() => {
    setStorageAvailable(writeLocalProfile({ lightMode, sessions: trainingSessions }))
  }, [lightMode, trainingSessions])

  useEffect(() => {
    document.documentElement.dataset.theme = lightMode ? 'light' : 'dark'
    const theme = lightMode ? '#f3f7f5' : '#0b1012'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${lightMode ? '#e4efeb' : '#11191b'}"/><path d="M32 8 50 15v14c0 13-8 22-18 27C22 51 14 42 14 29V15z" fill="none" stroke="${lightMode ? '#087f78' : '#3dd9cb'}" stroke-width="3"/><path d="M18 32h10l5-10 6 20 5-10h3" fill="none" stroke="${lightMode ? '#096e64' : '#9df2dc'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/><circle cx="32" cy="32" r="20" fill="none" stroke="${lightMode ? '#087f78' : '#3dd9cb'}" stroke-dasharray="2 5" opacity=".45"/></svg>`
    let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!icon) {
      icon = document.createElement('link')
      icon.rel = 'icon'
      document.head.appendChild(icon)
    }
    icon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`
  }, [lightMode])

  const runAnalysis = () => {
    setScanning(true)
    window.setTimeout(() => {
      setAnalysis(analyzeMessage(message))
      setScanning(false)
    }, 650)
  }

  const loadExample = () => {
    setMessage('From: Account Security <alerts@secure-account-check.co>\nSubject: URGENT — account suspended\n\nYour account is suspended. Verify immediately to avoid an arrest warrant and restore access: https://bit.ly/secure-review')
    setAnalysis(null)
  }

  const restartQuiz = () => {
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

  const exportProgress = async () => {
    const data = exportLocalProfile({ lightMode, sessions: trainingSessions })
    const json = JSON.stringify(data, null, 2)
    if (Capacitor.isNativePlatform()) {
      await Share.share({ title: 'CyberGuard AI training progress', text: json, dialogTitle: 'Export training progress' })
      return
    }
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'cyberguard-training-progress.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const clearProgress = () => {
    if (!window.confirm('Clear all saved training history from this device? This cannot be undone.')) return
    setTrainingSessions([])
  }

  const toggleClaim = (id: string) => setSelectedClaims((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const togglePermission = (id: string) => setPermissions((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const permissionSummary = permissionRisk(permissions)
  const selectedNav = navigation.find((item) => item.id === activeView)

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand-lockup" onClick={() => setActiveView('overview')} aria-label="CyberGuard AI overview">
          <span className="brand-mark"><Shield size={21} strokeWidth={1.8} /><ScanLine className="brand-scan" size={12} /></span>
          <span className="brand-copy"><strong>CYBERGUARD<span> AI</span></strong><small>SECURITY READINESS</small></span>
        </button>
        <div className="workspace-label">WORKSPACE <span>PERSONAL</span></div>
        <nav className="primary-nav" aria-label="Primary navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${activeView === id ? 'active' : ''}`} onClick={() => setActiveView(id)}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{activeView === id && <ChevronRight className="nav-current" size={14} />}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-note"><div className="note-icon"><LockKeyhole size={15} /></div><div><strong>Private by design</strong><p>Simulations run locally in your browser.</p></div><BadgeCheck size={15} className="note-check" /></div>
        <div className="sidebar-footer"><span>CYBERGUARD AI</span><span>VERSION 1.0</span></div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={13} /><strong>{selectedNav?.label}</strong></div>
          <div className="topbar-actions">
            <div className="system-state"><span className={`live-dot ${scanning ? 'scanning-dot' : ''}`} /> <span>{scanning ? 'ANALYZING' : 'SIMULATOR READY'}</span></div>
            <span className="topbar-divider" />
            <button className="icon-button theme-button" onClick={() => setLightMode((value) => !value)} aria-label={lightMode ? 'Switch to dark mode' : 'Switch to light mode'} title={lightMode ? 'Switch to dark mode' : 'Switch to light mode'}>
              {lightMode ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <span className="avatar">CG</span>
          </div>
        </header>

        <main className="content-area">
          {activeView === 'overview' && <Overview onNavigate={setActiveView} sessions={trainingSessions} storageAvailable={storageAvailable} exportProgress={exportProgress} clearProgress={clearProgress} />}
          {activeView === 'learn' && <Learn openLesson={openLesson} setOpenLesson={setOpenLesson} onNavigate={setActiveView} />}
          {activeView === 'message' && <MessageInspector message={message} setMessage={setMessage} analysis={analysis} scanning={scanning} runAnalysis={runAnalysis} loadExample={loadExample} />}
          {activeView === 'call' && <CallTriage selectedClaims={selectedClaims} toggleClaim={toggleClaim} />}
          {activeView === 'apps' && <PermissionAudit permissions={permissions} togglePermission={togglePermission} summary={permissionSummary} />}
          {activeView === 'matrix' && <EmergencyMatrix />}
          {activeView === 'challenge' && <ScenarioLab questionIndex={questionIndex} answer={answer} score={score} complete={quizComplete} setAnswer={(selected) => {
            if (answer !== null) return
            setAnswer(selected)
            if (selected === quizQuestions[questionIndex].correct) setScore((current) => current + 1)
          }} next={() => {
            if (questionIndex === quizQuestions.length - 1) finishQuiz()
            else { setQuestionIndex((current) => current + 1); setAnswer(null) }
          }} restart={restartQuiz} />}
        </main>
        <footer className="page-footer"><span>CYBERGUARD AI <span className="footer-separator">/</span> SECURITY AWARENESS</span><span>SIMULATIONS ONLY <span className="footer-separator">·</span> NO EXTERNAL SCANS</span></footer>
      </div>
    </div>
  )
}

function Overview({ onNavigate, sessions, storageAvailable, exportProgress, clearProgress }: { onNavigate: (view: ViewId) => void; sessions: TrainingSession[]; storageAvailable: boolean; exportProgress: () => void; clearProgress: () => void }) {
  const answered = sessions.reduce((total, session) => total + session.total, 0)
  const correct = sessions.reduce((total, session) => total + session.correct, 0)
  const accuracy = answered ? Math.round((correct / answered) * 100) : 0
  const lastSession = sessions[0] ? new Date(sessions[0].completedAt).toLocaleDateString() : 'Not yet'
  return <>
    <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR SECURITY DESK</div><h1>Stay sharp. Stay secure.</h1><p className="welcome-copy">Practical awareness for the threats that show up in everyday life.</p></div><div className="date-chip"><Activity size={14} /> PERSONAL WORKSPACE <span className="date-dot" /> ALL SYSTEMS NOMINAL</div></div>
    <div className="overview-banner"><div className="banner-orbit"><Radar size={72} strokeWidth={1} /></div><div className="banner-content"><span className="banner-kicker"><span className="live-dot" /> AWARENESS OVERVIEW</span><h2>Make the next click<br /><em>a conscious one.</em></h2><p>Learn the telltale signs, then practice what you’d do with safe, realistic simulations.</p><button className="button button-primary" onClick={() => onNavigate('challenge')}>Start a scenario <ArrowRight size={15} /></button></div><div className="banner-aside"><div className="banner-aside-label">TRAINING MODE</div><div className="banner-aside-value"><ShieldCheck size={19} /> Local &amp; private</div><div className="banner-aside-foot">No messages leave this device</div></div><div className="banner-index">01 <span>/</span> 04</div></div>
    <section className="progress-panel"><div className="progress-panel-heading"><div><div className="eyebrow">YOUR PRACTICE</div><h2>Training history</h2></div><span className={`storage-status ${storageAvailable ? '' : 'storage-warning'}`}><span />{storageAvailable ? 'SAVED ON THIS DEVICE' : 'LOCAL STORAGE UNAVAILABLE'}</span></div><div className="progress-body"><div className="progress-stats"><div><span>SCENARIOS COMPLETED</span><strong>{sessions.length}</strong></div><div><span>SAFER CHOICES</span><strong>{answered ? `${accuracy}%` : '—'}</strong></div><div><span>LAST PRACTICE</span><strong>{lastSession}</strong></div></div><div className="progress-history">{sessions.length ? <>{sessions.slice(0, 4).map((session) => <div className="history-row" key={session.completedAt}><span>{new Date(session.completedAt).toLocaleString()}</span><strong>{session.correct} / {session.total} safer choices</strong></div>)}</> : <p className="history-empty">Complete a scenario challenge to start a private training history on this device.</p>}</div></div><div className="progress-actions"><button className="text-action" onClick={exportProgress}><Download size={14} /> Export progress</button><button className="text-action clear-action" onClick={clearProgress} disabled={!sessions.length}><Trash2 size={14} /> Clear history</button><span>Only quiz summaries are saved. Pasted messages are never stored.</span></div></section>
    <div className="section-row"><div><div className="eyebrow">YOUR TOOLKIT</div><h2 className="subheading">Choose where to begin</h2></div><button className="text-action" onClick={() => onNavigate('learn')}>View all topics <ArrowRight size={14} /></button></div>
    <div className="module-grid">
      <ModuleCard index="01" icon={<Mail size={18} />} tone="cyan" title="Message inspector" description="Spot pressure tactics, suspicious links, and sender mismatches." meta="EMAIL · SMS" onClick={() => onNavigate('message')} />
      <ModuleCard index="02" icon={<Activity size={18} />} tone="rose" title="Call scam triage" description="Untangle coercive calls and find a safer next step." meta="IMPERSONATION" onClick={() => onNavigate('call')} />
      <ModuleCard index="03" icon={<Smartphone size={18} />} tone="amber" title="App permission audit" description="See when an app asks for more access than its job needs." meta="MOBILE SAFETY" onClick={() => onNavigate('apps')} />
      <ModuleCard index="04" icon={<ShieldAlert size={18} />} tone="cyan" title="Emergency matrix" description="Use a fast incident response checklist for calls, bank alerts, and device risk." meta="RECOVERY PLAN" onClick={() => onNavigate('matrix')} />
    </div>
    <div className="overview-lower">
      <div className="recent-panel"><div className="panel-heading"><div><div className="eyebrow">LEARN THE PATTERNS</div><h2>Three threats. Clearer signals.</h2></div><button className="icon-link" onClick={() => onNavigate('learn')} aria-label="Open learning hub"><ArrowUpRight size={17} /></button></div><div className="threat-list">
        <button className="threat-row" onClick={() => onNavigate('learn')}><span className="threat-icon threat-cyan"><Mail size={16} /></span><span className="threat-text"><strong>Phishing &amp; social engineering</strong><small>Deceptive senders, urgency, look-alike domains</small></span><span className="threat-count">01</span><ChevronRight size={15} /></button>
        <button className="threat-row" onClick={() => onNavigate('learn')}><span className="threat-icon threat-rose"><Activity size={16} /></span><span className="threat-text"><strong>Digital arrest &amp; call scams</strong><small>Authority impersonation and isolation tactics</small></span><span className="threat-count">02</span><ChevronRight size={15} /></button>
        <button className="threat-row" onClick={() => onNavigate('learn')}><span className="threat-icon threat-amber"><Smartphone size={16} /></span><span className="threat-text"><strong>Malicious apps &amp; sideloading</strong><small>Overreaching permissions and unsafe installs</small></span><span className="threat-count">03</span><ChevronRight size={15} /></button>
      </div></div>
      <aside className="quick-tip"><div className="tip-top"><span className="tip-symbol"><ShieldCheck size={17} /></span><span className="eyebrow">THE 10-SECOND RESET</span></div><h3>Stop.<br />Verify.<br /><span>Then act.</span></h3><p>Unexpected urgency is your cue to pause. Reach the organization through a number or address you already trust.</p><div className="tip-bottom"><span>GOOD HABIT</span><ArrowDownRight size={15} /></div></aside>
    </div>
  </>
}

function ModuleCard({ index, icon, tone, title, description, meta, onClick }: { index: string; icon: React.ReactNode; tone: string; title: string; description: string; meta: string; onClick: () => void }) {
  return <button className={`module-card module-${tone}`} onClick={onClick}><div className="module-card-top"><span className="module-icon">{icon}</span><span className="module-index">{index} <ArrowUpRight size={14} /></span></div><div className="module-meta">{meta}</div><h3>{title}</h3><p>{description}</p><span className="module-open">Open tool <ArrowRight size={14} /></span></button>
}

function Learn({ openLesson, setOpenLesson, onNavigate }: { openLesson: string | null; setOpenLesson: (id: string | null) => void; onNavigate: (view: ViewId) => void }) {
  const lessons = [
    { id: 'phishing', number: '01', icon: <Mail size={19} />, tone: 'cyan', title: 'Phishing & social engineering', summary: 'A convincing message can still be a trap. Read the sender, the ask, and the destination separately.', tags: ['EMAIL SPOOFING', 'HOMOGRAPH DOMAINS', 'URGENCY TACTICS'], points: ['Check the full sender address, not just its display name. Small spelling changes and unrelated domains are strong clues.', 'A look-alike domain may swap similar characters or use a subdomain to borrow a trusted brand’s appearance. Read from the rightmost domain label toward the left.', 'Unexpected urgency is designed to make verification feel costly. Open the service from a bookmark or type its known address instead of following a message link.'] },
    { id: 'calls', number: '02', icon: <Activity size={19} />, tone: 'rose', title: 'Digital arrest & telecom scams', summary: 'Scammers borrow authority, isolate you, and manufacture a crisis to keep you from checking the story.', tags: ['AUTHORITY IMPERSONATION', 'VIDEO CALL PRESSURE', 'PAYMENT COERCION'], points: ['A video call, uniform, caller ID, or official-sounding language does not authenticate the person on the other end.', 'Real investigations are not resolved through gift cards, crypto, UPI transfers, or “safe account” payments. Do not disclose codes or identity documents.', 'End the call. Contact the named agency using a number from its official website or another trusted document. Ask someone you trust to stay with you.'] },
    { id: 'apps', number: '03', icon: <Smartphone size={19} />, tone: 'amber', title: 'Malicious apps & sideloading', summary: 'A simple utility should not need powerful access to messages, notifications, or your whole screen.', tags: ['ACCESSIBILITY ABUSE', 'SMS INTERCEPTION', 'SIDELOADING'], points: ['Accessibility access can read screen content and automate taps across apps. Grant it only to an app whose core purpose clearly requires it.', 'SMS and notification access can expose one-time codes and private conversations. A flashlight or wallpaper app has no credible need for them.', 'Sideloading skips some store protections. Prefer reputable app stores, review the developer, and remove apps you do not recognize.'] },
  ]
  return <>
    <SectionHeading eyebrow="AWARENESS HUB / FIELD GUIDE" title="Know the playbook." description="Recognize the pattern before the pressure takes hold. These examples are educational, not live threat intelligence." />
    <div className="learn-intro"><div className="learn-intro-icon"><BookOpen size={19} /></div><div><strong>Three common entry points</strong><p>Each guide breaks down the tactic, the signal to notice, and what you can do next.</p></div><span className="learn-read-time">3 GUIDES <span>·</span> 5 MIN READ</span></div>
    <div className="lesson-list">{lessons.map((lesson) => <article className={`lesson-card lesson-${lesson.tone}`} key={lesson.id}>
      <div className="lesson-main"><div className="lesson-icon">{lesson.icon}</div><div className="lesson-content"><div className="lesson-number">FIELD NOTE {lesson.number}</div><h2>{lesson.title}</h2><p>{lesson.summary}</p><div className="lesson-tags">{lesson.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></div><button className="icon-button lesson-toggle" onClick={() => setOpenLesson(openLesson === lesson.id ? null : lesson.id)} aria-label={openLesson === lesson.id ? 'Collapse guide' : 'Expand guide'}>{openLesson === lesson.id ? <X size={17} /> : <ChevronDown size={17} />}</button></div>
      {openLesson === lesson.id && <div className="lesson-detail"><div className="lesson-detail-label">WHAT TO NOTICE</div><ol>{lesson.points.map((point, index) => <li key={point}><span>{String(index + 1).padStart(2, '0')}</span><p>{point}</p></li>)}</ol><button className="text-action" onClick={() => onNavigate(lesson.id === 'phishing' ? 'message' : lesson.id === 'calls' ? 'call' : 'apps')}>Practice this skill <ArrowRight size={14} /></button></div>}
    </article>)}</div>
    <div className="learn-disclaimer"><ShieldCheck size={15} /><span>For a real incident, contact your organization’s security team or local authorities through independently verified channels.</span></div>
  </>
}

function MessageInspector({ message, setMessage, analysis, scanning, runAnalysis, loadExample }: { message: string; setMessage: (value: string) => void; analysis: MessageAnalysis | null; scanning: boolean; runAnalysis: () => void; loadExample: () => void }) {
  return <>
    <SectionHeading eyebrow="INSPECTOR / MESSAGE TRIAGE" title="Read between the lines." description="A local, rule-based check for common message red flags. Nothing is uploaded or sent to an external service." />
    <div className="inspector-layout"><section className="tool-panel message-panel"><div className="tool-panel-heading"><div className="tool-icon cyan-icon"><Mail size={18} /></div><div><h2>Message inspector</h2><p>Paste the message text or email headers below.</p></div><span className="local-tag"><span /> LOCAL ONLY</span></div>
      <label className="field-label" htmlFor="message-input">MESSAGE CONTENT <span>TEXT STAYS IN YOUR BROWSER</span></label><textarea id="message-input" value={message} onChange={(event) => setMessage(event.target.value)} placeholder={'Paste a suspicious email, SMS, or email header…\n\nTip: include the From: line and any URLs for a more useful check.'} />
      <div className="input-footer"><span>{message.length} CHARACTERS <span className="footer-separator">·</span> NO FILES OR LINKS OPENED</span><button className="text-action" onClick={loadExample}><Copy size={13} /> Load safe example</button></div>
      <button className="button button-primary analyze-button" onClick={runAnalysis} disabled={!message.trim() || scanning}>{scanning ? <><span className="button-spinner" /> Checking locally…</> : <><ScanLine size={16} /> Analyze message <ArrowRight size={14} /></>}</button>
      {scanning && <div className="scan-track"><span /></div>}
    </section>
    <section className={`result-panel ${analysis ? 'has-result' : ''}`} aria-live="polite">{analysis ? <AnalysisResult analysis={analysis} /> : <div className="empty-result"><div className="empty-radar"><Radar size={32} strokeWidth={1.2} /></div><span className="eyebrow">AWAITING INPUT</span><h2>Your analysis<br />will appear here.</h2><p>We check the text for pressure tactics, suspicious URLs, and sender mismatches.</p><div className="result-foot"><LockKeyhole size={13} /> No external sandbox used</div></div>}</section></div>
    <div className="inspector-note"><TriangleAlert size={16} /><p><strong>A clean result does not mean a message is safe.</strong> This educational tool checks a small set of text patterns and cannot verify senders, links, or attachments.</p></div>
  </>
}

function AnalysisResult({ analysis }: { analysis: MessageAnalysis }) {
  return <div className="analysis-result"><div className="result-topline"><span className="eyebrow">LOCAL HEURISTIC RESULT</span><RiskBadge level={analysis.level} /></div><div className="score-block"><div className="score-number">{analysis.score}<span>/100</span></div><div className="score-copy"><strong>{analysis.level === 'Low' ? 'Few signals found' : `${analysis.level} risk signals found`}</strong><span>Rule-based indicator, not a verdict</span></div></div><div className="score-bar"><span className={`score-fill risk-fill-${analysis.level.toLowerCase()}`} style={{ width: `${Math.max(analysis.score, 2)}%` }} /></div><div className="findings-heading"><strong>Signals detected</strong><span>{analysis.findings.length} {analysis.findings.length === 1 ? 'FINDING' : 'FINDINGS'}</span></div>
    {analysis.findings.length ? <div className="finding-list">{analysis.findings.map((finding) => <div className="finding-item" key={finding.title}><span className="finding-mark"><AlertTriangle size={14} /></span><div><strong>{finding.title}</strong><p>{finding.detail}</p></div><span className="finding-points">+{finding.points}</span></div>)}</div> : <div className="no-findings"><CheckCircle2 size={16} /><span>No configured red flags matched this text.</span></div>}
    <div className="recommendation"><div className="recommendation-title"><ShieldCheck size={15} /> SAFER NEXT STEP</div><p>{analysis.recommendation}</p></div>
  </div>
}

function CallTriage({ selectedClaims, toggleClaim }: { selectedClaims: string[]; toggleClaim: (id: string) => void }) {
  const elevated = selectedClaims.length >= 2 || selectedClaims.includes('payment') || selectedClaims.includes('authority')
  return <>
    <SectionHeading eyebrow="TRIAGE / CALL & VIDEO SCAMS" title="Take back the call." description="Select what the caller said. This scenario is simulated and does not contact any hotline or agency." />
    <div className="call-layout"><section className="tool-panel call-panel"><div className="tool-panel-heading"><div className="tool-icon rose-icon"><Activity size={18} /></div><div><h2>What did they claim?</h2><p>Select all statements that match the call.</p></div><span className="scenario-id">SCENARIO 03</span></div>
      <div className="claim-list">{claims.map((claim) => <button key={claim.id} className={`claim-option ${selectedClaims.includes(claim.id) ? 'selected' : ''}`} onClick={() => toggleClaim(claim.id)}><span className="custom-check">{selectedClaims.includes(claim.id) && <Check size={13} />}</span><span className="claim-copy"><strong>{claim.label}</strong><small>{claim.detail}</small></span><ChevronRight size={15} /></button>)}</div>
      <div className="call-script"><div className="script-label"><span className="script-pulse" /> SIMULATED CALL TRANSCRIPT</div><p>“This is an urgent matter. Do not hang up or speak to anyone else. We need you to move your funds to a secure account while we investigate.”</p><span className="script-time">00:18 <span>·</span> UNKNOWN CALLER</span></div>
    </section><section className="call-result"><div className="call-verdict"><div className="verdict-icon"><ShieldAlert size={21} /></div><div><span className="eyebrow">TRIAGE ASSESSMENT</span><h2>{elevated ? 'Treat this as suspicious.' : 'Pause and verify independently.'}</h2></div></div><RiskBadge level={elevated ? 'Critical' : 'Medium'} /><p className="verdict-copy">{elevated ? 'These claims match common coercion tactics. No legitimate official will demand a secret transfer or prevent you from ending a call.' : 'A caller’s identity is not proven by caller ID, video, or an official-sounding script. Take time to verify before acting.'}</p>
      <div className="protocol-heading"><ClipboardCheck size={15} /> IMMEDIATE PROTOCOL</div><ol className="protocol-list"><li><span>01</span><p><strong>End the call.</strong> Do not argue, transfer funds, share codes, or install an app.</p></li><li><span>02</span><p><strong>Find a trusted channel.</strong> Use a number from the agency’s official website or known paperwork, not caller-provided details.</p></li><li><span>03</span><p><strong>Bring in someone you trust.</strong> If money or personal data was shared, contact your bank and local authorities promptly.</p></li></ol>
      <div className="hotline-note"><Globe2 size={15} /><p><strong>Need an official contact?</strong><br />Search your government or agency’s official website directly. Emergency numbers vary by location; we do not display unverified numbers.</p></div>
    </section></div>
    <div className="inspector-note"><CircleHelp size={16} /><p><strong>Already on a call?</strong> You can hang up. A real official will allow you to independently verify their identity through a published channel.</p></div>
  </>
}

function PermissionAudit({ permissions, togglePermission, summary }: { permissions: string[]; togglePermission: (id: string) => void; summary: ReturnType<typeof permissionRisk> }) {
  const appName = 'Flashlight utility'
  return <>
    <SectionHeading eyebrow="APP AUDIT / PERMISSION CHECKER" title="Does this app need that?" description="Build a sample permission profile and see how sensitive capabilities can combine into risk." />
    <div className="permission-layout"><section className="tool-panel permission-panel"><div className="tool-panel-heading"><div className="tool-icon amber-icon"><Smartphone size={18} /></div><div><h2>Permission profile</h2><p>Example app: <strong>{appName}</strong></p></div><span className="scenario-id">SAMPLE PROFILE</span></div><div className="permission-warning"><AlertTriangle size={16} /><span>Toggle permissions this app is requesting. Compare each one with its stated purpose.</span></div>
      <div className="permission-list">{appPermissions.map((permission) => <label key={permission.id} className={`permission-row ${permissions.includes(permission.id) ? 'permission-selected' : ''}`}><span className={`permission-symbol permission-${permission.id}`}>{permission.id === 'accessibility' ? <ScanLine size={16} /> : permission.id === 'sms' ? <Mail size={16} /> : permission.id === 'contacts' ? <Activity size={16} /> : permission.id === 'install' ? <ArrowDownRight size={16} /> : permission.id === 'camera' ? <Fingerprint size={16} /> : permission.id === 'location' ? <Globe2 size={16} /> : <Activity size={16} />}</span><span className="permission-copy"><strong>{permission.label}</strong><small>{permission.purpose}</small></span><input type="checkbox" checked={permissions.includes(permission.id)} onChange={() => togglePermission(permission.id)} /><span className="toggle-track" /></label>)}</div>
      <div className="permission-foot"><span><LockKeyhole size={13} /> SAMPLE ONLY · NO DEVICE ACCESS</span><button className="text-action" onClick={() => { for (const id of permissions) togglePermission(id) }}><RotateCcw size={13} /> Clear selection</button></div>
    </section><section className="permission-result"><div className="permission-score-head"><div><span className="eyebrow">COMBINATION RISK</span><h2>{summary.level} concern</h2></div><RiskBadge level={summary.level} /></div><div className="permission-score"><span>{summary.score}</span><span>/100</span><div className="score-bar"><span className={`score-fill risk-fill-${summary.level.toLowerCase()}`} style={{ width: `${Math.max(summary.score, 2)}%` }} /></div></div><div className="matrix-heading"><strong>Risk signals in this profile</strong><span>{permissions.length} ACTIVE</span></div>
      <div className="matrix-list">{permissions.length === 0 ? <div className="matrix-empty"><CheckCircle2 size={16} /> No permissions selected.</div> : appPermissions.filter((item) => permissions.includes(item.id)).map((permission) => <div className="matrix-row" key={permission.id}><span className="matrix-risk-dot" /><div><strong>{permission.label}</strong><p>{permission.purpose}</p></div></div>)}</div>
      {summary.hasSensitivePair && <div className="combo-alert"><TriangleAlert size={15} /><p><strong>High-risk combination:</strong> Accessibility plus SMS or notification access can expose codes and automate actions.</p></div>}
      {summary.hasInstallChain && <div className="combo-alert"><TriangleAlert size={15} /><p><strong>Install chain detected:</strong> Unknown-app installation plus Accessibility can enable additional software and hands-free control.</p></div>}
      <div className="recommendation permission-recommendation"><div className="recommendation-title"><ShieldCheck size={15} /> BEFORE YOU APPROVE</div><p>Ask whether each permission is essential to the app’s core feature. Deny unrelated access, verify the developer, and uninstall apps you do not trust.</p></div>
    </section></div>
    <div className="inspector-note"><TriangleAlert size={16} /><p><strong>Permissions are context-dependent.</strong> A high score is a prompt to review, not a malware verdict. This checker does not inspect installed apps or your device.</p></div>
  </>
}

function EmergencyMatrix() {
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
      phase: 'Within 1 hour',
      title: 'Check your device and accounts',
      detail: 'Review app permissions, remove unknown apps, and look for unfamiliar sign-ins, SMS code notifications, or app installs you did not approve.',
      tone: 'green',
    },
  ]

  const contacts = [
    { label: 'Bank fraud desk', value: 'Use the official number in your banking app, branch website, or the back of your card.', note: 'Do not use caller-provided numbers.' },
    { label: 'National cybercrime portal', value: 'Use the official authority or cybercrime website for your country or region.', note: 'Report the incident with screenshots and dates.' },
    { label: 'Mobile carrier / IMEI check', value: 'Contact your mobile provider to review SIM activity and ask about IMEI / device protections.', note: 'Verify with your provider’s official channel only.' },
    { label: 'Trusted family contact', value: 'Ask one person you trust to stay with you while you verify accounts and messages.', note: 'Keep them in the loop so you are not isolated.' },
  ]

  return <>
    <SectionHeading eyebrow="EMERGENCY RESPONSE / INCIDENT MATRIX" title="When the pressure is real, act in order." description="This checklist is designed for immediate recovery. Use official channels only — never a number someone gives you during the scam." />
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
          {contacts.map((contact) => (
            <div key={contact.label} className="contact-item">
              <span className="contact-label">{contact.label}</span>
              <strong>{contact.value}</strong>
              <small>{contact.note}</small>
            </div>
          ))}
        </div>
      </aside>
    </div>

    <div className="inspector-note">
      <ClipboardCheck size={16} />
      <p><strong>Important:</strong> If money, OTPs, or IDs were shared, contact your bank, payment provider, and the relevant official cybercrime authority as quickly as possible.</p>
    </div>
  </>
}

function ScenarioLab({ questionIndex, answer, score, complete, setAnswer, next, restart }: { questionIndex: number; answer: number | null; score: number; complete: boolean; setAnswer: (index: number) => void; next: () => void; restart: () => void }) {
  const question = quizQuestions[questionIndex]
  return <>
    <SectionHeading eyebrow="SCENARIO LAB / PRACTICE" title="Practice the pause." description="Three everyday scenarios. Choose a response, then see what signals you might have missed." />
    <div className="quiz-shell">
      {complete ? (
        <div className="quiz-complete">
          <div className="complete-mark"><BadgeCheck size={29} /></div>
          <span className="eyebrow">SESSION COMPLETE</span>
          <h2>{score === quizQuestions.length ? 'Nicely spotted.' : 'Good practice.'}</h2>
          <p>You identified {score} of {quizQuestions.length} safer responses. The explanations are the useful part; take them into the next unexpected message.</p>
          <div className="complete-score"><strong>{String(score).padStart(2, '0')}<span> / {quizQuestions.length}</span></strong><span>SAFER CHOICES</span></div>
          <button className="button button-primary" onClick={restart}><RotateCcw size={15} /> Run it again</button>
        </div>
      ) : (
        <div className="quiz-active">
          <div className="quiz-top"><div className="quiz-progress-label"><span className="eyebrow">{question.type}</span><span>SCENARIO <strong>0{questionIndex + 1}</strong> <span className="quiz-muted">/ 0{quizQuestions.length}</span></span></div><div className="quiz-progress"><span style={{ width: `${((questionIndex + 1) / quizQuestions.length) * 100}%` }} /></div></div>
          <div className="quiz-body">
            <div className="quiz-context"><div className="quiz-context-icon">{question.type.includes('EMAIL') ? <Mail size={18} /> : question.type.includes('PHONE') ? <Activity size={18} /> : <Smartphone size={18} />}</div><div><span className="eyebrow">INCOMING {question.type.split(' / ')[0]}</span><h2>{question.title}</h2></div></div>
            <div className="mock-message"><span className="mock-message-label"><span className="live-dot" /> SIMULATED MESSAGE</span><p>{question.message}</p><span className="mock-sender">UNKNOWN SENDER <span>·</span> JUST NOW</span></div>
            <div className="answer-label">WHAT WOULD YOU DO?</div>
            <div className="answer-options">{question.answers.map((choice, index) => <button key={choice} className={`answer-option ${answer !== null && index === question.correct ? 'answer-correct' : ''} ${answer === index && index !== question.correct ? 'answer-wrong' : ''}`} disabled={answer !== null} onClick={() => setAnswer(index)}><span className="answer-letter">{String.fromCharCode(65 + index)}</span><span>{choice}</span>{answer !== null && index === question.correct && <CheckCircle2 size={17} />}{answer === index && index !== question.correct && <X size={17} />}</button>)}</div>
            {answer !== null && <div className={`quiz-feedback ${answer === question.correct ? 'feedback-correct' : 'feedback-wrong'}`}><span>{answer === question.correct ? <CheckCircle2 size={17} /> : <TriangleAlert size={17} />}</span><div><strong>{answer === question.correct ? 'That’s the safer move.' : 'Here’s the safer move.'}</strong><p>{question.explanation}</p></div></div>}
            <div className="quiz-bottom"><span><ShieldCheck size={14} /> ALL SCENARIOS ARE SIMULATED</span><button className="button button-primary" disabled={answer === null} onClick={next}>{questionIndex === quizQuestions.length - 1 ? 'See results' : 'Next scenario'} <ArrowRight size={14} /></button></div>
          </div>
        </div>
      )}
    </div>
    <div className="quiz-privacy"><LockKeyhole size={14} /><span>Your choices stay in this tab. No account, tracking, or external scoring.</span></div>
  </>
}

export default App