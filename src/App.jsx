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
  const [placing, setPlacing] = useState(false) // lock rotation, allow placing dot
  const [pendingMarker, setPendingMarker] = useState(null)
  const chatRef = useRef(null)
  const recognitionRef = useRef(null)
  const viewerRef = useRef(null)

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

  const captureSnapshot = async (marker) => {
    const viewer = getViewer(); if (!viewer) return null
    try {
      const blob = await viewer.toBlob({ idealAspect: true, qualityArgument: 0.7, mimeType: 'image/jpeg' })
      if (!blob) throw new Error('no blob')
      const url = URL.createObjectURL(blob)
      const img = new Image()
      await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url })
      const maxW = 900; const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d'); ctx.drawImage(img,0,0,canvas.width,canvas.height)
      // draw all markers
      const rect = viewer.getBoundingClientRect()
      const scaleX = canvas.width / rect.width; const scaleY = canvas.height / rect.height
      const list = marker ? [marker] : markers
      list.forEach((m, idx) => {
        const mx = m.x * scaleX, my = m.y * scaleY
        ctx.beginPath(); ctx.arc(mx,my,18,0,Math.PI*2); ctx.strokeStyle='#c1121f'; ctx.lineWidth=4; ctx.stroke()
        ctx.beginPath(); ctx.arc(mx,my,5,0,Math.PI*2); ctx.fillStyle='#c1121f'; ctx.fill()
        const label = `Pain point ${idx+1}`
        ctx.font='bold 18px Arial'; const tw=ctx.measureText(label).width
        const lx=Math.min(Math.max(mx-tw/2-10,8),img.width-tw-28); const ly=Math.max(my-34,28)
        ctx.fillStyle='rgba(255,255,255,0.95)'; ctx.strokeStyle='#c1121f'; ctx.lineWidth=2
        ctx.fillRect(lx,ly-22,tw+20,28); ctx.strokeRect(lx,ly-22,tw+20,28)
        ctx.fillStyle='#c1121f'; ctx.fillText(label,lx+10,ly-3)
      })
      URL.revokeObjectURL(url)
      return canvas.toDataURL('image/jpeg', 0.75)
    } catch (e) { console.error('capture failed', e); return null }
  }

  const handleModelClick = async (event) => {
    if (!placing) return
    const viewer = getViewer(); if (!viewer) return
    const rect = viewer.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    let hit = null
    try { hit = viewer.positionAndNormalFromPoint ? viewer.positionAndNormalFromPoint(x,y) : null } catch(e){}
    // fallback: if no 3D hit, still place a 2D marker (snapshot will show red dot)
    setPendingMarker({
      id: uid(), x, y,
      pos: hit?.position || null,
      normal: hit?.normal || null,
      fallback: !hit
    })
  }

  const startPlacing = () => {
    const viewer = getViewer()
    if (viewer) viewer.removeAttribute('camera-controls') // lock rotation
    setPendingMarker(null)
    setPlacing(true)
  }
  const cancelPlacing = () => {
    const viewer = getViewer()
    if (viewer) viewer.setAttribute('camera-controls','')
    setPendingMarker(null)
    setPlacing(false)
  }
  const confirmMarker = async () => {
    if (!pendingMarker) return
    const imageDataUrl = await captureSnapshot(pendingMarker)
    const m = { ...pendingMarker, imageDataUrl, createdAt: nowStr() }
    setMarkers(prev => [...prev, m])
    const viewer = getViewer()
    if (viewer) viewer.setAttribute('camera-controls','')
    setPendingMarker(null)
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
      setMessages(prev => [...prev, { role:'assistant', text:'Please click on the 3D model to mark at least one pain area (you can rotate and add multiple points), then describe your concern.' }])
      return
    }
    const userMsg = { role:'user', text:`Body model: ${modelType}\nMarked pain points: ${markers.length}\nMessage: ${text}` }
    const history = [...messages, userMsg]
    setMessages(history); setInput(''); setLoading(true)
    try {
      // send up to 2 marker images (screenshots) to keep payload small
      const images = markers.map(m=>m.imageDataUrl).filter(Boolean).slice(0,2)
      // also capture a current overview shot with all markers
      const overview = await captureSnapshot(null)
      const allImages = overview ? [overview, ...images.filter(i=>i!==overview)].slice(0,2) : images
      const res = await fetch('/api/chat', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          bodyPart: `User-marked pain area(s) on ${modelType} 3D body model (${modelType} patient, ${markers.length} point(s), marked with red circles).`,
          userMessage: `[Patient model: ${modelType}] ${text}`,
          imageDataUrl: allImages[0] || null,
          images: allImages, // extra images
          messages: history.map(m=>({role:m.role, content:m.text}))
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
            <button className={modelType==='male'?'active':''} onClick={()=>switchModel('male')}>Male</button>
            <button className={modelType==='female'?'active':''} onClick={()=>switchModel('female')}>Female</button>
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
              <div className="model-wrap" onContextMenu={(e)=>e.preventDefault()} style={{cursor: placing ? 'crosshair' : 'grab'}}
                onClick={(e) => {
                  // fallback click handler (in case pointer events were swallowed)
                  if (!placing) return;
                  if (e.target.closest('button')) return;
                  // debounce: if pendingMarker was just set by pointerup, this is fine (will just move it)
                  handleModelClick(e);
                }}
              >
                <model-viewer ref={viewerRef} style={{width:'100%',height:'560px',background:'#f8f8f8'}}>
                  {markers.map((m,i)=> m.pos && m.normal ? (
                    <button key={m.id} slot={`hotspot-m${i}`} className="hotspot"
                      data-position={`${m.pos.x}m ${m.pos.y}m ${m.pos.z}m`}
                      data-normal={`${m.normal.x}m ${m.normal.y}m ${m.normal.z}m`}>
                      <span className="hotspot-dot"></span>
                    </button>
                  ) : null)}
                  {pendingMarker && pendingMarker.pos && pendingMarker.normal && (
                    <button slot="hotspot-pending" className="hotspot"
                      data-position={`${pendingMarker.pos.x}m ${pendingMarker.pos.y}m ${pendingMarker.pos.z}m`}
                      data-normal={`${pendingMarker.normal.x}m ${pendingMarker.normal.y}m ${pendingMarker.normal.z}m`}>
                      <span className="hotspot-dot pending"></span>
                    </button>
                  )}
                </model-viewer>
                {/* 2D fallback marker overlay (always shows where user clicked) */}
                {pendingMarker && (
                  <div style={{position:'absolute', left: pendingMarker.x-12, top: pendingMarker.y-12, width:24, height:24, borderRadius:'50%', border:'3px solid #c1121f', background:'rgba(193,18,31,0.18)', pointerEvents:'none', boxShadow:'0 0 0 3px #fff'}}>
                    <div style={{position:'absolute', left:7, top:7, width:4, height:4, borderRadius:'50%', background:'#c1121f'}}></div>
                  </div>
                )}
                {!modelLoaded && <div className="model-loading">Loading 3D model...</div>}
                {placing && <div className="lock-banner">{pendingMarker ? 'Marker placed. Click “Done” to save, or click another spot to move it.' : 'View locked. Click on the body to place a marker.'}</div>}
              </div>

              <div style={{display:'flex', gap:10, flexWrap:'wrap', marginTop:14, width:'100%'}}>
                {!placing ? (
                  <button className="btn-primary" style={{width:'auto'}} onClick={startPlacing}>Lock view & place marker</button>
                ) : (
                  <>
                    <button className="btn-primary" style={{width:'auto'}} onClick={confirmMarker} disabled={!pendingMarker}>Done (save marker)</button>
                    <button className="btn-secondary" onClick={cancelPlacing}>Cancel</button>
                  </>
                )}
                {markers.length>0 && !placing && <button className="btn-secondary" onClick={clearMarkers}>Clear all</button>}
              </div>

              <div className="selected-readout" style={{width:'100%'}}>
                <div>
                  <div className="label">Marked pain points</div>
                  <div className="value"><span>{markers.length}</span> point(s) saved</div>
                </div>
                <div className="small">{placing ? 'Rotation locked for marker placement' : 'Rotate model freely, then lock to place a marker'}</div>
              </div>
              {markers.length>0 && (
                <div className="marker-list">
                  {markers.map((m,i)=>(<span className="marker-chip" key={m.id}>Point {i+1} <button onClick={()=>removeMarker(m.id)}>×</button></span>))}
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
                {messages.map((m,i)=>(<div key={i} className={`msg ${m.role}`}><div className="msg-meta">{m.role==='user'?'You':'Revora Coach'}</div>{m.text}</div>))}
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
