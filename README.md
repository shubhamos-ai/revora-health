# Revora Health

**AI-guided physical therapy & recovery, connected to real care.**  
Founded by **Surya Kukkapalli**.

Revora Health helps people move from pain to a clear next step. Users mark the exact pain area on a 3D body model, describe symptoms by text or voice, and receive structured, safety-first AI guidance — with a path to connect to a licensed physical therapist in minutes.

**Live demo:** https://revora.shubhamos.com  
**Explainer video (5 min):** `revora-video/renders/revora-video_2026-12-17_13-54-42.mp4` (local project video)

---

## Problem

Recovery often breaks down between clinic visits:
- Patients don’t know what to do when pain flares up.
- Access to the right physical therapist can be slow/confusing.
- Generic advice online is not personalized to the body area or symptoms.
- Patients need safe guidance now, not just at the next appointment.

## Solution

Revora Health is a web app that combines:
- **Interactive 3D body selection** (male/female model) to pinpoint pain.
- **Visual pain marking** (draw/erase, VIBGYOR colors) on the exact area.
- **AI recovery coach** (NVIDIA NIM vision model) that reads the marked snapshot + symptoms.
- **Voice support** (Speech-to-Text input, Text-to-Speech replies).
- **Session history** (mock sign-in, previous sessions, new session flow).
- **Safety-first guidance** with clear red flags and provider escalation.

> Revora Coach provides general educational guidance — not diagnosis or prescriptions — and encourages licensed PT care when appropriate.

## How It Works

1. **Sign in** (demo mock auth) and create a session (choose male/female model).
2. **Rotate & lock** the 3D body view, then **mark/draw** the exact pain area.
3. **Describe symptoms** by text or voice (pain level, onset, triggers, etc.).
4. Revora sends the **marked body snapshot + message** to the AI coach.
5. Get **structured guidance** (what it may be, what to do now, what to avoid, red flags, follow-up questions) and connect to a licensed PT.

## Key Features

- 3D human body model (male/female, full-body view)
- Lock view & mark pain area (draw/erase, VIBGYOR colors)
- 3D-anchored marks that follow the body when rotated
- Saved mark snapshots per session
- AI chat with formatted, structured responses
- Voice input (STT) and voice reply (TTS) toggle
- Session management (previous sessions / new session)
- White/black/red clinical UI
- Medical disclaimer and safety escalation

## Tech Stack

- **Frontend:** React + Vite, custom CSS
- **3D:** `@google/model-viewer` (GLB male/female models)
- **AI:** NVIDIA NIM API (`/v1/chat/completions`) — vision-capable model (`nvidia/nemotron-3.5-super-vl-120b-a12b`)
- **Backend:** Vercel serverless function (`api/chat.js`)
- **Speech:** Browser Web Speech API (STT) + SpeechSynthesis (TTS)
- **Deployment:** Vercel

## Project Structure

```text
revora-health/
├── api/
│   └── chat.js              # NVIDIA NIM chat endpoint (vision + text)
├── public/
│   └── models/
│       ├── male.glb
│       └── female.glb
├── src/
│   ├── App.jsx              # UI, 3D marker flow, chat, sessions
│   ├── main.jsx
│   └── index.css
├── index.html
├── vercel.json
└── package.json
```

## Local Development

```bash
npm install
npm run dev
```

Create a `.env` (or set Vercel env var):

```bash
NVIDIA_NIM_API_KEY=your_nvidia_nim_api_key
# optional
NVIDIA_NIM_MODEL=nvidia/nemotron-3.5-super-vl-120b-a12b
```

Build:

```bash
npm run build
```

## API

### `POST /api/chat`

Request body:

```json
{
  "bodyPart": "User-marked pain area(s) on male 3D body model...",
  "userMessage": "[Patient model: male] pain after running...",
  "imageDataUrl": "data:image/jpeg;base64,...",
  "images": ["data:image/jpeg;base64,..."],
  "messages": [{"role":"user","content":"..."}]
}
```

Response:

```json
{ "reply": "...structured guidance...", "model": "..." }
```

## Safety & Responsible AI

- No diagnosis and no medication prescriptions.
- Clear red-flag escalation (severe/sudden/worsening symptoms, numbness, chest pain, post-surgical concerns).
- Encourages connection with a licensed physical therapist for personalized care.
- User-marked visual context is used to improve relevance, not to replace clinical evaluation.

## Demo Pitch (Short)

Revora Health makes recovery continuous. Instead of waiting in pain between appointments, a patient can point to the exact area on a 3D body, explain symptoms, and get safe, structured AI guidance instantly — then connect to a licensed physical therapist in minutes.

## Author / Credit

- **Founder:** Surya Kukkapalli
- **Product/demo build:** Revora Health web prototype

## License

Prototype / demo project.
