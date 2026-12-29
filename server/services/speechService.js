const { SarvamAIClient } = require('sarvamai');

const REQUEST_TIMEOUT_MS = 15000;

const BCP47_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
  ta: 'ta-IN',
  bn: 'bn-IN',
};

const NPC_SPEAKERS = {
  elder_aranya: 'shubh',
  kavi_mira: 'kavya',
  lohar_vikram: 'aditya',
};

function getClient() {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey || apiKey === 'your_sarvam_api_key_here') {
    return null;
  }
  return new SarvamAIClient({ apiSubscriptionKey: apiKey });
}

function withTimeout(promise, ms) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Sarvam speech request timed out')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

async function synthesizeSpeech({ text, language = 'en', npcId = 'elder_aranya' }) {
  const client = getClient();
  if (!client) {
    return {
      available: false,
      audioBase64: null,
      mimeType: 'audio/wav',
      error: 'Voice synthesis requires SARVAM_API_KEY on the server.',
    };
  }

  const languageCode = BCP47_MAP[language] || 'en-IN';
  const speaker = NPC_SPEAKERS[npcId] || 'shubh';
  const safeText = String(text || '').trim().slice(0, 1200);

  if (!safeText) {
    const err = new Error('Text is required for speech synthesis.');
    err.statusCode = 400;
    throw err;
  }

  try {
    const response = await withTimeout(
      client.textToSpeech.convert({
        text: safeText,
        language_code: languageCode,
        speaker,
        model: 'bulbul:v3',
        pace: 1.0,
      }),
      REQUEST_TIMEOUT_MS,
    );

    const audioBase64 = Array.isArray(response?.audios) ? response.audios[0] : null;
    if (!audioBase64) {
      return {
        available: false,
        audioBase64: null,
        mimeType: 'audio/wav',
        error: 'No audio returned by Sarvam TTS.',
      };
    }

    return {
      available: true,
      audioBase64,
      mimeType: 'audio/wav',
      speaker,
      languageCode,
    };
  } catch (error) {
    console.error('[Sarvam TTS Error]', error.message || error);
    return {
      available: false,
      audioBase64: null,
      mimeType: 'audio/wav',
      error: 'Voice synthesis temporarily unavailable.',
    };
  }
}

async function transcribeSpeech({ audioBase64, mimeType = 'audio/webm', language = 'en' }) {
  const client = getClient();
  if (!client) {
    return {
      available: false,
      transcript: '',
      error: 'Speech recognition requires SARVAM_API_KEY on the server.',
    };
  }

  const buffer = Buffer.from(audioBase64, 'base64');
  if (!buffer.length || buffer.length > 3 * 1024 * 1024) {
    const err = new Error('Audio payload must be between 1 byte and 3 MB.');
    err.statusCode = 400;
    throw err;
  }

  const languageCode = BCP47_MAP[language] || 'unknown';
  const ext = mimeType.includes('wav')
    ? 'wav'
    : mimeType.includes('ogg')
      ? 'ogg'
      : mimeType.includes('mp4')
        ? 'mp4'
        : 'webm';

  try {
    const response = await withTimeout(
      client.speechToText.transcribe({
        file: {
          data: buffer,
          filename: `player-voice.${ext}`,
          contentType: mimeType,
        },
        model: 'saaras:v4',
        mode: 'transcribe',
        language_code: languageCode,
      }),
      REQUEST_TIMEOUT_MS,
    );

    const transcript =
      typeof response?.transcript === 'string' ? response.transcript.trim() : '';

    return {
      available: true,
      transcript,
      languageCode: response?.language_code || languageCode,
    };
  } catch (error) {
    console.error('[Sarvam STT Error]', error.message || error);
    return {
      available: false,
      transcript: '',
      error: 'Could not transcribe audio. Please type your message instead.',
    };
  }
}

module.exports = {
  synthesizeSpeech,
  transcribeSpeech,
};
