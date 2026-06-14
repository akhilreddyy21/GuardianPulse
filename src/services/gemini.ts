import { GoogleGenAI } from "@google/genai/web";

let ai: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI | null {
  if (ai) return ai;
  const key = process.env.GEMINI_API_KEY;
  if (key && key !== 'undefined' && key.trim() !== '' && !key.includes('YOUR_')) {
    try {
      ai = new GoogleGenAI({ apiKey: key });
      return ai;
    } catch (e) {
      console.error("Failed to initialize GoogleGenAI client:", e);
    }
  }
  return null;
}

function localFallbackAnalysis(transcript: string) {
  const lowercase = transcript.toLowerCase();
  
  // High-priority danger keywords for real-time safety fallback
  const dangerKeywords = ['help', 'police', 'stop', 'fire', 'emergency', 'run', 'hurt', 'danger', 'please', 'no', 'kill', 'attack', 'dont', 'don\'t'];
  const matchedKeywords = dangerKeywords.filter(kw => lowercase.includes(kw));
  
  const hasDanger = matchedKeywords.length > 0;
  const dangerLevel = hasDanger ? Math.min(0.3 + matchedKeywords.length * 0.2, 0.95) : 0.1;
  const shouldAlert = dangerLevel > 0.6;
  
  let detectedEmotion = "Calm";
  let clinicalSummary = "No active threat patterns or vocal distress indicators detected in local scan.";
  
  if (dangerLevel > 0.7) {
    detectedEmotion = "Panic / Distress";
    clinicalSummary = `Local analysis detected urgent distress patterns with keywords: ${matchedKeywords.join(', ')}.`;
  } else if (dangerLevel > 0.4) {
    detectedEmotion = "Anxious / Guarded";
    clinicalSummary = `Elevated tension noted during local analysis (keywords: ${matchedKeywords.join(', ')}).`;
  }
  
  return {
    dangerLevel,
    detectedEmotion,
    isPotentialJoke: false,
    keywordTriggers: matchedKeywords,
    shouldAlert,
    clinicalSummary,
    escalationPattern: dangerLevel > 0.5
  };
}

export async function analyzeDistressSignal(transcript: string, conversationHistory: string[] = []) {
  const client = getAIClient();
  if (!client) {
    console.warn("Gemini API client not initialized. Using local fallback analysis.");
    return localFallbackAnalysis(transcript);
  }

  try {
    const context = conversationHistory.length > 1
      ? `Prior speech: ${conversationHistory.slice(0, -1).map((t, i) => `[${i + 1}] "${t}"`).join(' | ')}\nCurrent: "${transcript}"`
      : `"${transcript}"`;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Analyze this real-time emergency detection transcript for genuine distress, fear, or danger. Respond ONLY with valid JSON.

${context}

Rules:
- Distinguish real emergencies from jokes/acting
- Look for: pleading, repetition, imperatives (stop/help/please), panic, fear
- escalationPattern=true if tension rises across prior speech
- shouldAlert=true ONLY if dangerLevel > 0.7 AND verified real threat (not a joke)

Respond with this exact JSON structure (no markdown, no extra text):
{
  "dangerLevel": 0.0,
  "detectedEmotion": "Calm",
  "isPotentialJoke": false,
  "keywordTriggers": [],
  "shouldAlert": false,
  "clinicalSummary": "one sentence analysis",
  "escalationPattern": false
}`,
      config: { responseMimeType: "application/json" }
    });

    const raw = response.text?.trim() || '{}';
    return JSON.parse(raw);
  } catch (error) {
    console.error("Distress analysis failed, falling back to local analysis:", error);
    return localFallbackAnalysis(transcript);
  }
}

export async function getSafetyRecommendations(context: string) {
  const client = getAIClient();
  if (!client) {
    return "Stay in a well-lit area. Contact your primary emergency contact. Head towards the nearest public space.";
  }

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `The user is in a potentially unsafe situation: "${context}". 
      Provide 3 brief, tactical safety instructions the user can follow right now. Keep it under 20 words each.`,
    });

    return response.text;
  } catch (error) {
    console.error("Safety tips failed:", error);
    return "Stay in a well-lit area. Contact your primary emergency contact. Head towards the nearest public space.";
  }
}
