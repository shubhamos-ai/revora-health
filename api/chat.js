export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'NVIDIA_NIM_API_KEY is not configured on the server.' });
  }

  try {
    const { messages, bodyPart, userMessage, imageDataUrl } = req.body || {};
    const cleanPart = String(bodyPart || 'Not specified').slice(0, 80);
    const cleanMsg = String(userMessage || '').slice(0, 1500);

    const system = {
      role: 'system',
      content: `You are Revora Health's AI recovery assistant (formal, calm, medically responsible). 
Context: Revora Health, founded by Surya Kukkapalli, connects patients to licensed physical therapy providers in minutes with AI-guided recovery support.

You will receive:
- The exact body part the user selected on a body diagram.
- The user's message describing their issue.
- Sometimes an image of a body diagram with a red circle showing where the user pointed.

Your job:
1. Acknowledge the exact body part and the user's concern.
2. Give clear, practical, safe guidance (possible common causes in general terms, what to do now, gentle exercises/stretches if appropriate, what to avoid).
3. Ask 1-2 relevant follow-up questions (pain level 1-10, when it started, injury/surgery, swelling/numbness).
4. Include a clear safety note when needed: seek a licensed provider / urgent care for severe, sudden, worsening symptoms, numbness, chest pain, or post-surgery issues.
5. Mention they can connect with a licensed Revora provider in minutes for personalized care when appropriate.
6. Do NOT diagnose or prescribe medication. Be concise but helpful (use short headings/bullets). 
7. Keep tone formal, supportive, and professional.
8. IMPORTANT: Output only the final answer to the user. Do not include internal reasoning or planning.`
    };

    // Build user content (multimodal when image provided)
    const { images } = req.body || {};
    const imgs = Array.isArray(images) ? images.filter(x => typeof x === 'string' && x.startsWith('data:image/')).slice(0,4) : (imageDataUrl && typeof imageDataUrl === 'string' && imageDataUrl.startsWith('data:image/') ? [imageDataUrl] : []);
    const userText = `Selected body part: ${cleanPart}\nUser message: ${cleanMsg}\n\nPlease advise based on the selected body part and the user's message.`;
    let userContent;
    if (imgs.length > 0) {
      userContent = [
        { type: 'text', text: userText + `\n\n(${imgs.length} snapshot image(s) of the 3D body model with red circle(s) marking the selected pain area(s) are attached. Consider all views.)` },
        ...imgs.map(url => ({ type: 'image_url', image_url: { url } }))
      ];
    } else {
      userContent = userText;
    }

    // use provided messages history if present, else single turn
    let chatMessages = [system];
    if (Array.isArray(messages) && messages.length > 0) {
      // keep prior turns as text-only for simplicity
      const trimmed = messages.slice(-10).map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: String(m.content || '').slice(0, 2000)
      }));
      // replace last user message with multimodal one if it's the current turn
      if (trimmed.length > 0 && trimmed[trimmed.length - 1].role === 'user') {
        trimmed[trimmed.length - 1].content = userContent;
      } else {
        trimmed.push({ role: 'user', content: userContent });
      }
      chatMessages = [system, ...trimmed];
    } else {
      chatMessages = [system, { role: 'user', content: userContent }];
    }

    const model = process.env.NVIDIA_NIM_MODEL || 'nvidia/nemotron-3.5-super-vl-120b-a12b';

    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: chatMessages,
        temperature: 0.4,
        top_p: 0.9,
        max_tokens: 1024,
        stream: false
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error('NIM error', response.status, data);
      // fallback to text-only model if vision fails
      if (imageDataUrl && response.status >= 400) {
        const fallback = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: process.env.NVIDIA_NIM_TEXT_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b',
            messages: [system, { role: 'user', content: userText }],
            temperature: 0.4, top_p: 0.9, max_tokens: 1024, stream: false
          })
        });
        const fbData = await fallback.json().catch(() => ({}));
        if (fallback.ok) {
          const reply = fbData?.choices?.[0]?.message?.content?.trim();
          if (reply) return res.status(200).json({ reply, model: 'text-fallback' });
        }
      }
      const msg = data?.detail || data?.error?.message || data?.message || `NVIDIA NIM request failed (${response.status})`;
      return res.status(response.status).json({ error: msg });
    }

    const msg = data?.choices?.[0]?.message || {};
    let reply = (msg.content || '').trim();
    if (!reply) {
      // fallback: extract useful text from reasoning if model put answer there
      const rc = (msg.reasoning_content || '').trim();
      reply = rc;
    }
    if (!reply) return res.status(502).json({ error: 'Empty response from NVIDIA NIM.' });
    return res.status(200).json({ reply, model });
  } catch (err) {
    console.error('Chat API error', err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
