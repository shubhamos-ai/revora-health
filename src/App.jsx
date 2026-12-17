import { useEffect, useRef, useState } from 'react'

const MODELS = {
  male: '/models/male.glb',
  female: '/models/female.glb',
}

const uid = () => Math.random().toString(36).slice(2, 10)
const nowStr = () => new Date().toLocaleString()

function loadUsers() {
  try { return JSON.parse(localStorage.getItem('revora_users') || '{}') } catch { return {} }
}
function saveUsers(u) { localStorage.setItem('revora_users', JSON.stringify(u)) }
function sessionsKey(email) { return `revora_sessions_${email.toLowerCase()}` }

function renderInline(text) {
  // bold **text**
  const parts = []
  let rest = text
  let key = 0
  while (rest.length) {
    const m = rest.match(/\*\*(.+?)\*\*/)
    if (!m) { parts.push(rest); break }
    if (m.index > 0) parts.push(rest.slice(0, m.index))
    parts.push(<strong key={key++}>{m[1]}</strong>)
    rest = rest.slice(m.index + m[0].length)
  }
  return parts
}

function FormattedMessage({ text }) {
  const lines = String(text || '').split('\n')
  const blocks = []
  let list = []
  const flushList = () => { if (list.length) { blocks.push({type:'ul', items:list}); list=[] } }
  for (let raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) { flushList(); continue }
    const h = line.match(/^(#{1,3})\s+(.*)/)
    if (h) { flushList(); blocks.push({type:'h', level:h[1].length, text:h[2]}); continue }
    const li = line.match(/^[-*]\s+(.*)/) || line.match(/^\d+[.)]\s+(.*)/)
    if (li) { list.push(li[1]); continue }
    flushList(); blocks.push({type:'p', text:line})
  }
  flushList()
  return (
    <div className="fmt-msg">
      {blocks.map((b,i) => {
        if (b.type==='h') {
          const Tag = b.level===1 ? 'h4' : b.level===2 ? 'h5' : 'h6'
          return <Tag key={i} style={{margin:'10px 0 6px', color:'#111'}}>{renderInline(b.text)}</Tag>
        }
        if (b.type==='ul') return <ul key={i} style={{margin:'6px 0 8px 18px'}}>{b.items.map((it,j)=><li key={j} style={{marginBottom:4}}>{renderInline(it)}</li>)}</ul>
        return <p key={i} style={{margin:'6px 0'}}>{renderInline(b.text)}</p>
      })}
    </div>
  )
}
function loadSessions(email) {
  try { return JSON.parse(localStorage.getItem(sessionsKey(email)) || '[]') } catch { return [] }
}
function saveSessions(email, sessions) { localStorage.setItem(sessionsKey(email), JSON.stringify(sessions)) }

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('revora_user') || 'null') } catch { return null }
  })
  const [view, setView] = useState(user ? 'sessions' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authErr, setAuthErr] = useState('')
  const [sessions, setSessions] = useState([])
  const [current, setCurrent] = useState(null)
  const [showNewSession, setShowNewSession] = useState(false)
  const [newModelType, setNewModelType] = useState('male')

  useEffect(() => { if (user) { setSessions(loadSessions(user.email)); setView('sessions') } }, [user])

  const login = (e) => {
    e.preventDefault()
    setAuthErr('')
    const em = email.trim().toLowerCase()
    if (!em || !em.includes('@') || password.length < 4) { setAuthErr('Enter a valid email and a password (min 4 characters).'); return }
    const users = loadUsers()
    if (users[em] && users[em].password !== password) { setAuthErr('Incorrect password for this email (mock auth).'); return }
    users[em] = { email: em, password }
    saveUsers(users)
    localStorage.setItem('revora_user', JSON.stringify({ email: em }))
    setUser({ email: em })
  }
  const logout = () => {
    localStorage.removeItem('revora_user')
    setUser(null); setCurrent(null); setView('login'); setEmail(''); setPassword('')
  }

  const createSession = () => {
    setNewModelType('male')
    setShowNewSession(true)
  }
  const startSession = () => {
    const s = { id: uid(), createdAt: new Date().toISOString(), createdLabel: nowStr(), modelType: newModelType, markers: [], messages: [
      { role: 'assistant', text: `Welcome to your Revora session (${newModelType} body model). Rotate the model, lock the view, place a marker on the pain area, then click Done. Add more markers from other angles if needed, then describe your concern.` }
    ] }
    const next = [s, ...sessions]
    setSessions(next); saveSessions(user.email, next)
    setCurrent(s); setView('session'); setShowNewSession(false)
  }
  const openSession = (s) => { setCurrent(s); setView('session') }
  const deleteSession = (id) => {
    const next = sessions.filter(s => s.id !== id)
    setSessions(next); saveSessions(user.email, next)
  }
  const persistCurrent = (patch) => {
    setCurrent(prev => {
      const updated = { ...prev, ...patch }
      setSessions(old => {
        const next = old.map(s => s.id === updated.id ? updated : s)
        saveSessions(user.email, next)
        return next
      })
      return updated
    })
  }

  return (
    <div>
      <div className="topbar">
        <div className="container topbar-inner">
          <div><strong>Revora Health</strong><span className="dot">•</span>AI-Guided Physical Therapy & Recovery</div>
          <div>{user ? <span>{user.email} · <button style={{textDecoration:'underline'}} onClick={logout}>Logout</button></span> : 'Founded by Surya Kukkapalli'}</div>
        </div>
      </div>

      <header className="header">
        <div className="container header-inner">
          <div className="brand">
            <div className="brand-mark">R</div>
            <div>
              <h1>Revora <span>Health</span></h1>
              <p>Connected care beyond the clinic</p>
            </div>
          </div>
          <div className="header-right">
            {user && view !== 'sessions' && <button className="btn-secondary" onClick={() => setView('sessions')}>← Sessions</button>}
            <div className="badge"><span className="live"></span>Secure AI-assisted guidance</div>
          </div>
        </div>
      </header>

      {!user && view === 'login' && (
        <main className="auth-wrap">
          <div className="container" style={{display:'grid', placeItems:'center'}}>
            <form className="auth-card" onSubmit={login}>
              <h2>Sign in</h2>
              <p>Access your Revora recovery sessions. (Mock sign-in for demo.)</p>
              {authErr && <div style={{marginBottom:16, padding:'12px 14px', background:'#fdebec', color:'#9b0f19', fontSize:13}}>{authErr}</div>}
              <div className="field">
                <label>Email</label>
                <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div className="field">
                <label>Password</label>
                <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter password" required />
              </div>
              <button className="btn-primary" type="submit">Continue</button>
              <div className="muted-note">Demo only: credentials are stored locally in your browser (mock auth). Do not use a real password.</div>
            </form>
          </div>
        </main>
      )}

      {user && view === 'sessions' && (
        <main className="sessions-wrap">
          <div className="container">
            <div className="sessions-head">
              <div>
                <h2>Your sessions</h2>
                <p>Review previous sessions or start a new one.</p>
              </div>
              <button className="btn-primary" style={{width:'auto'}} onClick={createSession}>+ Create new session</button>
            </div>

            {showNewSession && (
              <div className="panel" style={{marginBottom:24}}>
                <div className="panel-head"><div><h3>New Session</h3><p>Select body model before starting.</p></div></div>
                <div className="panel-body">
                  <div style={{fontSize:13, fontWeight:600, marginBottom:10, color:'#222'}}>Choose model</div>
                  <div className="model-toggle" style={{marginBottom:18}}>
                    <button className={newModelType==='male'?'active':''} onClick={()=>setNewModelType('male')}>Male</button>
                    <button className={newModelType==='female'?'active':''} onClick={()=>setNewModelType('female')}>Female</button>
                  </div>
                  <div style={{display:'flex', gap:10, flexWrap:'wrap'}}>
                    <button className="btn-primary" style={{width:'auto'}} onClick={startSession}>Start session</button>
                    <button className="btn-secondary" onClick={()=>setShowNewSession(false)}>Cancel</button>
                  </div>
                </div>
              </div>
            )}
            {sessions.length === 0 ? (
              <div className="empty">No sessions yet. Create a new session to begin.</div>
            ) : (
              <div className="session-list">
                {sessions.map(s => (
                  <div className="session-item" key={s.id}>
                    <div>
                      <h4>Session — {s.createdLabel}</h4>
                      <p>{s.modelType === 'female' ? 'Female' : 'Male'} model · {s.markers?.length || 0} marked point(s) · {s.messages?.length || 0} messages</p>
                    </div>
                    <div className="session-actions">
                      <button className="btn-secondary" onClick={() => openSession(s)}>Open</button>
                      <button className="btn-secondary" onClick={() => deleteSession(s.id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      )}

      {user && view === 'session' && current && (
        <SessionView
          key={current.id}
          session={current}
          onBack={() => { setSessions(loadSessions(user.email)); setView('sessions') }}
          onChange={persistCurrent}
        />
      )}

      <footer className="footer">
        <div className="container footer-inner">
          <div><strong>Revora Health</strong> — AI-guided physical therapy & recovery. Founded by Surya Kukkapalli.</div>
          <div>Powered by NVIDIA NIM · 3D body guidance</div>
        </div>
      </footer>
    </div>
  )
}

const VIBGYOR = [
  {name:'Red', value:'#e53935'},
  {name:'Orange', value:'#fb8c00'},
  {name:'Yellow', value:'#fdd835'},
  {name:'Green', value:'#43a047'},
  {name:'Blue', value:'#1e88e5'},
  {name:'Indigo', value:'#3949ab'},
  {name:'Violet', value:'#8e24aa'},
]

function SessionView({ session, onBack, onChange }) {
  const [modelType, setModelType] = useState(session.modelType || 'male')
  const [markers, setMarkers] = useState(session.markers || [])
  const [messages, setMessages] = useState(session.messages || [])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [voiceReply, setVoiceReply] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceSupported, setVoiceSupported] = useState({ stt: false, tts: false })
  const [modelLoaded, setModelLoaded] = useState(false)
  const [placing, setPlacing] = useState(false) // lock rotation, allow drawing
  const [pendingMarker, setPendingMarker] = useState(null)
  const [drawColor, setDrawColor] = useState('#e53935')
  const [brushSize, setBrushSize] = useState(6)
  const [hasDrawing, setHasDrawing] = useState(false)
  const [tool, setTool] = useState('draw') // draw | erase
  const chatRef = useRef(null)
  const recognitionRef = useRef(null)
  const viewerRef = useRef(null)
  const drawCanvasRef = useRef(null)
  const drawingRef = useRef({drawing:false, last:null})

  useEffect(() => { const SR = window.SpeechRecognition || window.webkitSpeechRecognition; setVoiceSupported({ stt: !!SR, tts: 'speechSynthesis' in window }) }, [])
  useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight }, [messages, loading])
  useEffect(() => { onChange({ modelType, markers, messages }) }, [modelType, markers, messages]) // eslint-disable-line

  const speak = (text) => { if (!('speechSynthesis' in window)) return; window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang='en-US'; window.speechSynthesis.speak(u) }
  const stopSpeaking = () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel() }

  const toggleListen = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return
    if (listening) { recognitionRef.current?.stop(); setListening(false); return }
    const rec = new SR(); rec.lang='en-US'; rec.interimResults=true; rec.continuous=false
    let finalText=''
    rec.onresult = (e) => { let interim=''; for(let i=e.resultIndex;i<e.results.length;i++){ const t=e.results[i][0].transcript; if(e.results[i].isFinal) finalText+=t; else interim+=t } setInput(prev => (prev.replace(/\s*\[listening\.\.\.\].*$/,'') + ' ' + (finalText||interim)).trim()) }
    rec.onerror = () => setListening(false); rec.onend = () => setListening(false)
    recognitionRef.current = rec; setListening(true); rec.start()
  }

  const getViewer = () => viewerRef.current

  const captureSnapshot = async (marker, includeDrawing=false) => {
    const viewer = getViewer(); if (!viewer) return null
    try {
      const blob = await viewer.toBlob({ idealAspect: true, qualityArgument: 0.8, mimeType: 'image/jpeg' })
      if (!blob) throw new Error('no blob')
      const url = URL.createObjectURL(blob)
      const img = new Image()
      await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url })
      const maxW = 1000; const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d'); ctx.drawImage(img,0,0,canvas.width,canvas.height)
      const rect = viewer.getBoundingClientRect()
      const scaleX = canvas.width / rect.width; const scaleY = canvas.height / rect.height

      // composite drawing overlay if requested
      if (includeDrawing) {
        const dc = drawCanvasRef.current
        if (dc && dc.width > 0 && dc.height > 0) {
          ctx.drawImage(dc, 0, 0, dc.width, dc.height, 0, 0, canvas.width, canvas.height)
        }
      }

      // draw marker dot (for the saved point / or for explicit marker list)
      const list = marker ? [marker] : markers
      list.forEach((m, idx) => {
        if (!m || (m.x == null || m.y == null)) return
        const mx = m.x * scaleX, my = m.y * scaleY
        const color = m.color || '#c1121f'
        ctx.beginPath(); ctx.arc(mx,my,14,0,Math.PI*2); ctx.strokeStyle=color; ctx.lineWidth=3; ctx.stroke()
        ctx.beginPath(); ctx.arc(mx,my,4,0,Math.PI*2); ctx.fillStyle=color; ctx.fill()
        const label = `Pain point ${marker ? (markers.length + 1) : (idx+1)}`
        ctx.font='bold 16px Arial'; const tw=ctx.measureText(label).width
        const lx=Math.min(Math.max(mx-tw/2-10,8),canvas.width-tw-28); const ly=Math.max(my-28,28)
        ctx.fillStyle='rgba(255,255,255,0.95)'; ctx.strokeStyle=color; ctx.lineWidth=2
        ctx.fillRect(lx,ly-22,tw+20,26); ctx.strokeRect(lx,ly-22,tw+20,26)
        ctx.fillStyle=color; ctx.fillText(label,lx+10,ly-3)
      })
      URL.revokeObjectURL(url)
      return canvas.toDataURL('image/jpeg', 0.8)
    } catch (e) { console.error('capture failed', e); return null }
  }

  const clearDrawCanvas = () => {
    const c = drawCanvasRef.current; if (!c) return
    const ctx = c.getContext('2d'); ctx.clearRect(0,0,c.width,c.height)
    setHasDrawing(false)
  }

  const syncCanvasSize = () => {
    const c = drawCanvasRef.current; const viewer = getViewer(); if (!c || !viewer) return
    const rect = viewer.getBoundingClientRect()
    const w = Math.round(rect.width); const h = Math.round(rect.height)
    if (c.width !== w || c.height !== h) {
      // preserve drawing
      const tmp = document.createElement('canvas'); tmp.width=c.width; tmp.height=c.height
      tmp.getContext('2d').drawImage(c,0,0)
      c.width=w; c.height=h
      c.getContext('2d').drawImage(tmp,0,0)
    }
  }

  const handleModelClick = async (event) => {
    if (!placing) return
    const viewer = getViewer(); if (!viewer) return
    const rect = viewer.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const clientX = event.clientX
    const clientY = event.clientY
    let hit = null
    let surface = null
    try { if (viewer.positionAndNormalFromPoint) hit = viewer.positionAndNormalFromPoint(clientX, clientY); } catch(e){}
    try { if (viewer.surfaceFromPoint) surface = viewer.surfaceFromPoint(clientX, clientY); } catch(e){}
    setPendingMarker({
      id: uid(), x, y,
      pos: hit?.position || null,
      normal: hit?.normal || null,
      surface: surface || null,
      fallback: !hit && !surface
    })
  }

  const startPlacing = () => {
    const viewer = getViewer()
    if (viewer) viewer.removeAttribute('camera-controls') // lock rotation
    setPendingMarker(null)
    setPlacing(true)
    setTimeout(() => { syncCanvasSize(); clearDrawCanvas(); }, 50)
  }
  const cancelPlacing = () => {
    const viewer = getViewer()
    if (viewer) viewer.setAttribute('camera-controls','')
    setPendingMarker(null)
    clearDrawCanvas()
    setPlacing(false)
  }
  const confirmMarker = async () => {
    if (!pendingMarker && !hasDrawing) return
    const viewer = getViewer(); if (!viewer) return
    // make a marker position (center of drawing if no click point)
    let marker = pendingMarker
    const rect = viewer.getBoundingClientRect()
    if (!marker) {
      marker = { id: uid(), x: rect.width/2, y: rect.height/2, pos:null, normal:null, surface:null, fallback:true }
    }
    // try to get 3D hit (position+normal) and surface
    // NOTE: model-viewer expects client (viewport) coordinates
    const tryHit = (px,py) => {
      const clientX = rect.left + px;
      const clientY = rect.top + py;
      let pos=null, normal=null, surface=null;
      try { if (typeof viewer.positionAndNormalFromPoint === 'function') { const hit = viewer.positionAndNormalFromPoint(clientX, clientY); if (hit) { pos=hit.position; normal=hit.normal; } } } catch(e) {}
      try { if (typeof viewer.surfaceFromPoint === 'function') { surface = viewer.surfaceFromPoint(clientX, clientY); } } catch(e) {}
      return {pos, normal, surface};
    }
    if (!marker.pos && !marker.surface) {
      const candidates = [
        [marker.x, marker.y],
        [marker.x-8, marker.y], [marker.x+8, marker.y],
        [marker.x, marker.y-8], [marker.x, marker.y+8],
        [marker.x-16, marker.y], [marker.x+16, marker.y],
        [marker.x, marker.y-16], [marker.x, marker.y+16],
        [marker.x-30, marker.y-10], [marker.x+30, marker.y-10],
        [marker.x-40, marker.y], [marker.x+40, marker.y],
        [marker.x, marker.y-40], [marker.x, marker.y+40],
      ]
      // also scan a small grid around center of viewer
      for (let gx=0.25; gx<=0.75; gx+=0.1) {
        for (let gy=0.2; gy<=0.8; gy+=0.1) {
          candidates.push([rect.width*gx, rect.height*gy]);
        }
      }
      for (const [px,py] of candidates) {
        const hit = tryHit(px,py);
        if (hit.pos || hit.surface) {
          marker = { ...marker, pos: hit.pos || marker.pos, normal: hit.normal || marker.normal, surface: hit.surface || null, fallback:false };
          break;
        }
      }
    } else {
      const cx = rect.left + marker.x;
      const cy = rect.top + marker.y;
      if (!marker.surface) {
        try { if (typeof viewer.surfaceFromPoint === 'function') marker.surface = viewer.surfaceFromPoint(cx, cy); } catch(e) {}
      }
      if (!marker.pos) {
        try { if (typeof viewer.positionAndNormalFromPoint === 'function') { const hit = viewer.positionAndNormalFromPoint(cx, cy); if (hit) { marker.pos = hit.position; marker.normal = hit.normal; } } } catch(e) {}
      }
    }

    // capture drawing overlay as transparent PNG (downscaled for storage)
    const dc = drawCanvasRef.current
    let drawingDataUrl = null
    let drawW = Math.round(rect.width)
    let drawH = Math.round(rect.height)
    if (dc && hasDrawing) {
      // downscale for storage/perf
      const maxW = 600
      const sc = Math.min(1, maxW / dc.width)
      const tmp = document.createElement('canvas')
      tmp.width = Math.round(dc.width * sc); tmp.height = Math.round(dc.height * sc)
      tmp.getContext('2d').drawImage(dc, 0, 0, tmp.width, tmp.height)
      drawingDataUrl = tmp.toDataURL('image/png')
      drawW = dc.width; drawH = dc.height // keep original display size for alignment
    }

    const imageDataUrl = await captureSnapshot(marker, true)
    // capture camera orbit for fallback
    let cameraOrbit = null
    try { if (viewer.getCameraOrbit) { const o = viewer.getCameraOrbit(); cameraOrbit = {theta:o.theta, phi:o.phi, radius:o.radius}; } } catch(e) {}

    // debug
    const debug = {
      hasPosFn: typeof viewer.positionAndNormalFromPoint,
      hasSurfaceFn: typeof viewer.surfaceFromPoint,
      viewerLoaded: viewer.loaded,
      rectW: rect.width, rectH: rect.height,
      markerX: marker.x, markerY: marker.y
    }

    const m = {
      ...marker,
      imageDataUrl,
      drawingDataUrl,
      drawW, drawH,
      // anchor in canvas coords
      anchorX: marker.x,
      anchorY: marker.y,
      cameraOrbit,
      createdAt: nowStr(),
      color: drawColor,
      _debug: debug
    }
    setMarkers(prev => [...prev, m])
    viewer.setAttribute('camera-controls','')
    setPendingMarker(null)
    clearDrawCanvas()
    setPlacing(false)
  }

  // set model src when type changes
  useEffect(() => {
    const viewer = getViewer(); if (!viewer) return
    setModelLoaded(false)
    viewer.setAttribute('src', MODELS[modelType])
    viewer.setAttribute('alt', `${modelType} 3D body model`)
    viewer.setAttribute('shadow-intensity','0.7')
    viewer.setAttribute('exposure','0.95')
    viewer.setAttribute('camera-orbit','0deg 75deg 4.2m')
    viewer.setAttribute('min-camera-orbit','auto auto 3.2m')
    viewer.setAttribute('max-camera-orbit','auto auto 6m')
    viewer.setAttribute('field-of-view','32deg')
    viewer.setAttribute('interaction-prompt','none')
  }, [modelType])

  // toggle camera controls based on placing
  useEffect(() => {
    const viewer = getViewer(); if (!viewer) return
    if (!placing) viewer.setAttribute('camera-controls',''); else viewer.removeAttribute('camera-controls')
  }, [placing])

  // events
  useEffect(() => {
    const viewer = getViewer(); if (!viewer) return
    const prevent = (e) => e.preventDefault()
    viewer.addEventListener('contextmenu', prevent)
    const onLoad = () => setModelLoaded(true)
    viewer.addEventListener('load', onLoad)
    if (viewer.loaded) setModelLoaded(true)

    let down = null
    const onDown = (e) => { down = {x:e.clientX,y:e.clientY, t:Date.now()} }
    const onUp = (e) => {
      if (!down) return
      const dx = Math.abs(e.clientX - down.x)
      const dy = Math.abs(e.clientY - down.y)
      const dt = Date.now() - down.t
      down = null
      if (dx < 8 && dy < 8 && dt < 800) handleModelClick(e)
    }
    viewer.addEventListener('pointerdown', onDown)
    viewer.addEventListener('pointerup', onUp)
    // also listen on window-level for pointerup in case viewer swallows it
    const onUpWindow = (e) => {
      if (!down) return
      // only if target is inside viewer/wrapper
      const rect = viewer.getBoundingClientRect()
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom
      if (!inside) { down = null; return }
      const dx = Math.abs(e.clientX - down.x)
      const dy = Math.abs(e.clientY - down.y)
      const dt = Date.now() - down.t
      down = null
      if (dx < 8 && dy < 8 && dt < 800) handleModelClick(e)
    }
    window.addEventListener('pointerup', onUpWindow)

    return () => {
      viewer.removeEventListener('contextmenu', prevent)
      viewer.removeEventListener('load', onLoad)
      viewer.removeEventListener('pointerdown', onDown)
      viewer.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointerup', onUpWindow)
    }
  }, [placing, pendingMarker, markers, modelType]) // eslint-disable-line

  const removeMarker = (id) => setMarkers(prev => prev.filter(m=>m.id!==id))
  const clearMarkers = () => setMarkers([])

  const switchModel = (type) => { setModelType(type); setMarkers([]); setModelLoaded(false) }

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return
    if (markers.length === 0) {
      setMessages(prev => [...prev, { role:'assistant', text:'Please mark at least one pain area on the 3D model (lock view, draw/mark, then Done), then describe your concern.' }])
      return
    }
    const displayText = text
    const aiText = `Body model: ${modelType}\nMarked pain points: ${markers.length}\nMessage: ${text}`
    const userMsg = { role:'user', text: displayText, aiText }
    const history = [...messages, userMsg]
    setMessages(history); setInput(''); setLoading(true)
    try {
      // send marker snapshots (these include the painted marks) + current overview
      const markerImages = markers.map(m=>m.imageDataUrl).filter(Boolean).slice(0,3)
      const overview = await captureSnapshot(null)
      const allImages = [overview, ...markerImages].filter(Boolean).slice(0,3)
      const res = await fetch('/api/chat', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          bodyPart: `User-marked pain area(s) on ${modelType} 3D body model (${modelType} patient, ${markers.length} point(s), marked/painted by user).`,
          userMessage: `[Patient model: ${modelType}] ${text}`,
          imageDataUrl: allImages[0] || null,
          images: allImages,
          messages: history.map(m=>({role:m.role, content: m.aiText || m.text}))
        })
      })
      const data = await res.json()
      const reply = data.reply || data.error || "Sorry, I couldn't generate a response. Please try again."
      setMessages(prev => [...prev, { role:'assistant', text: reply }])
      if (voiceReply) speak(reply)
    } catch (e) {
      const errMsg = "I'm having trouble connecting right now. Please try again in a moment."
      setMessages(prev => [...prev, { role:'assistant', text: errMsg }])
      if (voiceReply) speak(errMsg)
    } finally { setLoading(false) }
  }

  return (
    <main className="workspace">
      <div className="container">
        <div className="toolbar-row">
          <div>
            <button className="btn-secondary" onClick={onBack} style={{marginBottom:10}}>← Back to sessions</button>
            <div className="small">Session: {session.createdLabel}</div>
          </div>
          <div className="model-toggle">
            <span style={{alignSelf:'center', fontSize:13, color:'#555', marginRight:6}}>Body model:</span>
            <span style={{padding:'10px 16px', border:'1px solid #111', background:'#111', color:'#fff', fontWeight:600, fontSize:13}}>{modelType === 'female' ? 'Female' : 'Male'} (locked)</span>
          </div>
        </div>

        <div className="workspace-grid">
          <div className="panel">
            <div className="panel-head">
              <div>
                <h3>1. Mark Pain Area(s)</h3>
                <p>Rotate/zoom the 3D model and click exact pain points. Add multiple points if needed.</p>
              </div>
            </div>
            <div className="panel-body body-wrap">
              <div className="body-instruction"><strong>Tip:</strong> Drag to rotate, scroll to zoom, click to mark. Rotate to another side and click again for multiple pain areas.</div>
              <div className="model-wrap" onContextMenu={(e)=>e.preventDefault()} style={{cursor: placing ? 'crosshair' : 'grab'}}>
                <model-viewer ref={viewerRef} style={{width:'100%',height:'560px',background:'#f8f8f8'}}>
                  {markers.map((m,i)=> (m.pos && m.normal) || m.surface ? (
                    <button key={m.id} slot={`hotspot-m${i}`} className="hotspot"
                      {...(m.surface ? {'data-surface': m.surface} : {})}
                      {...(!m.surface && m.pos ? {'data-position': `${m.pos.x}m ${m.pos.y}m ${m.pos.z}m`} : {})}
                      {...(!m.surface && m.normal ? {'data-normal': `${m.normal.x}m ${m.normal.y}m ${m.normal.z}m`} : {})}
                      style={{background:'transparent', border:'none', padding:0, pointerEvents:'none'}}>
                      {m.drawingDataUrl ? (
                        <div style={{position:'relative', width:0, height:0, pointerEvents:'none'}}>
                          <img
                            src={m.drawingDataUrl}
                            alt=""
                            style={{
                              position:'absolute',
                              left: -(m.anchorX ?? m.x ?? 0),
                              top: -(m.anchorY ?? m.y ?? 0),
                              width: (m.drawW || 400),
                              height: (m.drawH || 560),
                              maxWidth:'none',
                              pointerEvents:'none',
                              opacity: 0.95
                            }}
                          />
                          <span className="hotspot-dot" style={{background: m.color || '#c1121f', position:'absolute', left:-9, top:-9}}></span>
                        </div>
                      ) : (
                        <span className="hotspot-dot" style={{background: m.color || '#c1121f'}}></span>
                      )}
                    </button>
                  ) : null)}
                </model-viewer>

                {/* static fallback overlay for saved marks without 3D anchor (visible when not placing) */}
                {!placing && markers.filter(m => !(m.pos && m.normal) && !m.surface && m.drawingDataUrl).map((m,i) => (
                  <img key={'ov-'+m.id}
                    src={m.drawingDataUrl}
                    alt=""
                    style={{
                      position:'absolute', left:0, top:0, width:'100%', height:'100%',
                      pointerEvents:'none', opacity:0.95
                    }}
                  />
                ))}

                {/* drawing canvas overlay */}
                <canvas
                  ref={drawCanvasRef}
                  style={{
                    position:'absolute', left:0, top:0, width:'100%', height:'100%',
                    zIndex: 5,
                    pointerEvents: placing ? 'auto' : 'none',
                    cursor: placing ? 'crosshair' : 'default',
                    touchAction: 'none'
                  }}
                  onPointerDown={(e) => {
                    if (!placing) return;
                    e.preventDefault();
                    syncCanvasSize();
                    const c = drawCanvasRef.current; if(!c) return;
                    const rect = c.getBoundingClientRect();
                    const x = e.clientX - rect.left; const y = e.clientY - rect.top;
                    drawingRef.current = { drawing:true, last:{x,y}, moved:false, start:{x,y} };
                    // place/preview marker position too
                    handleModelClick(e);
                    c.setPointerCapture?.(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!placing || !drawingRef.current.drawing) return;
                    const c = drawCanvasRef.current; if(!c) return;
                    const rect = c.getBoundingClientRect();
                    const x = e.clientX - rect.left; const y = e.clientY - rect.top;
                    const ctx = c.getContext('2d');
                    const last = drawingRef.current.last || {x,y};
                    ctx.save();
                    ctx.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
                    ctx.strokeStyle = tool === 'erase' ? 'rgba(0,0,0,1)' : drawColor;
                    ctx.lineWidth = tool === 'erase' ? Math.max(brushSize * 2, 12) : brushSize;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.beginPath();
                    ctx.moveTo(last.x, last.y);
                    ctx.lineTo(x, y);
                    ctx.stroke();
                    ctx.restore();
                    drawingRef.current.last = {x,y};
                    if (Math.abs(x - drawingRef.current.start.x) > 2 || Math.abs(y - drawingRef.current.start.y) > 2) drawingRef.current.moved = true;
                    if (!hasDrawing) setHasDrawing(true);
                  }}
                  onPointerUp={(e) => {
                    if (!placing) return;
                    const c = drawCanvasRef.current;
                    if (c) { const rect=c.getBoundingClientRect(); const x=e.clientX-rect.left; const y=e.clientY-rect.top;
                      // if just a dot click, draw a dot
                      if (!drawingRef.current.moved) {
                        const ctx=c.getContext('2d');
                        ctx.save();
                        ctx.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
                        ctx.fillStyle = tool === 'erase' ? 'rgba(0,0,0,1)' : drawColor;
                        const r = tool === 'erase' ? Math.max(brushSize, 8) : Math.max(3,brushSize/2);
                        ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
                        ctx.restore();
                        setHasDrawing(true);
                      }
                    }
                    drawingRef.current = {drawing:false,last:null,moved:false,start:null};
                  }}
                  onPointerLeave={() => { drawingRef.current = {drawing:false,last:null,moved:false,start:null}; }}
                />

                {!modelLoaded && <div className="model-loading">Loading 3D model...</div>}
                {placing && <div className="lock-banner">{hasDrawing || pendingMarker ? 'Marking added. You can draw more, then click “Done” to save.' : 'View locked. Draw on the pain area (or click to place a dot).'}</div>}
              </div>

              <div style={{display:'flex', gap:10, flexWrap:'wrap', marginTop:14, width:'100%', alignItems:'center'}}>
                {!placing ? (
                  <button className="btn-primary" style={{width:'auto'}} onClick={startPlacing}>Lock view & mark pain area</button>
                ) : (
                  <>
                    <button className="btn-primary" style={{width:'auto'}} onClick={confirmMarker} disabled={!pendingMarker && !hasDrawing}>Done (save mark)</button>
                    <button className="btn-secondary" onClick={clearDrawCanvas}>Clear drawing</button>
                    <button className="btn-secondary" onClick={cancelPlacing}>Cancel</button>
                  </>
                )}
                {markers.length>0 && !placing && <button className="btn-secondary" onClick={clearMarkers}>Clear all</button>}
              </div>

              {placing && (
                <div style={{width:'100%', marginTop:12, padding:'12px 14px', border:'1px solid #e3e3e3', background:'#fafafa'}}>
                  <div style={{display:'flex', justifyContent:'space-between', gap:12, alignItems:'center', marginBottom:10, flexWrap:'wrap'}}>
                    <div style={{fontSize:12, fontWeight:700, color:'#333'}}>MARKER TOOL</div>
                    <div style={{display:'flex', gap:8}}>
                      <button onClick={()=>setTool('draw')} style={{padding:'8px 12px', border:'1px solid ' + (tool==='draw'?'#111':'#ccc'), background: tool==='draw'?'#111':'#fff', color: tool==='draw'?'#fff':'#333', fontSize:12, fontWeight:600}}>Draw</button>
                      <button onClick={()=>setTool('erase')} style={{padding:'8px 12px', border:'1px solid ' + (tool==='erase'?'#111':'#ccc'), background: tool==='erase'?'#111':'#fff', color: tool==='erase'?'#fff':'#333', fontSize:12, fontWeight:600}}>Eraser</button>
                    </div>
                  </div>
                  <div style={{fontSize:12, fontWeight:700, marginBottom:8, color:'#333'}}>COLOR (VIBGYOR)</div>
                  <div style={{display:'flex', gap:8, flexWrap:'wrap', alignItems:'center'}}>
                    {VIBGYOR.map(c => (
                      <button key={c.name} onClick={() => { setDrawColor(c.value); setTool('draw'); }} title={c.name}
                        style={{width:28, height:28, borderRadius:'50%', background:c.value, border: drawColor===c.value && tool==='draw' ? '3px solid #111' : '2px solid #fff', boxShadow:'0 0 0 1px #bbb', cursor:'pointer'}} />
                    ))}
                    <span style={{fontSize:12, color:'#666', marginLeft:8}}>{tool==='erase' ? 'Eraser' : (VIBGYOR.find(c=>c.value===drawColor)?.name || 'Color')}</span>
                    <label style={{fontSize:12, color:'#666', marginLeft:'auto', display:'flex', alignItems:'center', gap:8}}>Size
                      <input type="range" min="3" max="24" value={brushSize} onChange={e=>setBrushSize(Number(e.target.value))} />
                    </label>
                  </div>
                </div>
              )}

              <div className="selected-readout" style={{width:'100%'}}>
                <div>
                  <div className="label">Marked pain points</div>
                  <div className="value"><span>{markers.length}</span> point(s) saved</div>
                </div>
                <div className="small">{placing ? 'Rotation locked for marker placement' : 'Rotate model freely, then lock to place a marker'}</div>
              </div>
              {markers.length>0 && (
                <div style={{width:'100%', marginTop:12}}>
                  <div style={{fontSize:12, fontWeight:700, color:'#333', marginBottom:8}}>SAVED MARKS (visible on body snapshot)</div>
                  <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(140px, 1fr))', gap:10}}>
                    {markers.map((m,i)=>(
                      <div key={m.id} style={{border:'1px solid #ddd', background:'#fff'}}>
                        {m.imageDataUrl ? (
                          <img src={m.imageDataUrl} alt={`Pain point ${i+1}`} style={{width:'100%', height:120, objectFit:'cover', display:'block', background:'#f8f8f8'}} />
                        ) : (
                          <div style={{height:120, display:'grid', placeItems:'center', color:'#777', fontSize:12}}>No snapshot</div>
                        )}
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px 10px', fontSize:12}}>
                          <span><span style={{display:'inline-block',width:10,height:10,borderRadius:'50%',background:m.color||'#c1121f',marginRight:6,verticalAlign:'middle'}}></span>Point {i+1}</span>
                          <button onClick={()=>removeMarker(m.id)} style={{color:'#c1121f', fontWeight:700}}>Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="panel consult-panel">
            <div className="panel-head">
              <div>
                <h3>2. Describe Your Concern</h3>
                <p>Share symptoms by text or voice. Marked snapshots are sent to AI.</p>
              </div>
            </div>
            <div className="panel-body">
              <div className="context-box">
                <div className="row"><span className="k">Model:</span><span className="v">{modelType === 'female' ? 'Female' : 'Male'}</span></div>
                <div className="row"><span className="k">Marked points:</span><span className={`v ${markers.length?'red':''}`}>{markers.length} (snapshots captured)</span></div>
                <div className="row"><span className="k">Will be sent:</span><span className="v">Marked body snapshot(s) + your message</span></div>
              </div>

              <div className="chat-log" ref={chatRef}>
                {messages.map((m,i)=>(
                  <div key={i} className={`msg ${m.role}`}>
                    <div className="msg-meta">{m.role==='user'?'You':'Revora Coach'}</div>
                    {m.role === 'assistant' ? <FormattedMessage text={m.text} /> : <div style={{whiteSpace:'pre-wrap'}}>{m.text}</div>}
                  </div>
                ))}
                {loading && <div className="msg assistant"><div className="msg-meta">Revora Coach</div><div className="typing"><span></span><span></span><span></span></div></div>}
              </div>

              <div className="controls">
                <button className={`toggle ${voiceReply?'on':''}`} onClick={()=>{ if(voiceReply) stopSpeaking(); setVoiceReply(v=>!v) }}><span className="indicator"></span>Voice reply {voiceReply?'ON':'OFF'}</button>
                <button className={`mic-btn ${listening?'listening':''}`} onClick={toggleListen} disabled={!voiceSupported.stt}>{listening?'● Listening... (click to stop)':(voiceSupported.stt?'🎤 Speak (STT)':'STT not supported')}</button>
                {voiceSupported.tts && <button className="toggle" onClick={stopSpeaking}>Stop voice</button>}
              </div>

              <div className="input-row">
                <textarea value={input} onChange={e=>setInput(e.target.value)} placeholder={markers.length?"Describe the issue (pain level, when it started, what makes it worse, etc.)":"Mark pain point(s) on the 3D model first, then describe your concern..."} onKeyDown={(e)=>{ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); send(); } }} />
                <button className="send-btn" onClick={send} disabled={loading}>{loading?'Sending...':'Send'}</button>
              </div>

              <div className="disclaimer"><strong>Medical notice:</strong> Revora Coach provides general, educational guidance and is not a diagnosis or a substitute for a licensed healthcare professional. For severe, sudden, worsening symptoms, numbness, chest pain, or post-surgical concerns, seek professional medical care immediately.</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
