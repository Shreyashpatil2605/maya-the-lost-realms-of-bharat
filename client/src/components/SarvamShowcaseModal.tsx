import { useRef, useState } from 'react';
import { LANGUAGES } from '../i18n/translations';
import {
  requestSpeechToText,
  requestTextToSpeech,
  sendNpcDialogue,
} from '../services/api';
import type { HeroClassId, LanguageCode } from '../types/game';

interface SarvamShowcaseModalProps {
  initialLanguage: LanguageCode;
  heroClass: HeroClassId;
  onClose: () => void;
}

const DEMO_NPCS = [
  { id: 'elder_aranya', name: 'Elder Aranya', role: 'Village Lorekeeper' },
  { id: 'kavi_mira', name: 'Kavi Mira', role: 'Poet & Herbalist' },
  { id: 'sage_veda', name: 'Sage Veda', role: 'Temple Guardian' },
  { id: 'mirage_zoya', name: 'Mirage Weaver Zoya', role: 'Desert Illusionist' },
  { id: 'herald_indra', name: 'Fallen Herald Indra', role: 'Sky Citadel Sentinel' },
];

export function SarvamShowcaseModal({
  initialLanguage,
  heroClass,
  onClose,
}: SarvamShowcaseModalProps) {
  const [npcId, setNpcId] = useState(DEMO_NPCS[0].id);
  const [language, setLanguage] = useState<LanguageCode>(initialLanguage);
  const [input, setInput] = useState('');
  const [reply, setReply] = useState<string>(
    'Ask any NPC a question by text or microphone to see Sarvam-105B dialogue + TTS voice output in action.',
  );
  const [source, setSource] = useState<'sarvam' | 'fallback' | null>(null);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playVoice = async (text: string) => {
    setSpeaking(true);
    try {
      const tts = await requestTextToSpeech({ text, language, npcId });
      if (tts.audioBase64) {
        const audio = new Audio(`data:audio/wav;base64,${tts.audioBase64}`);
        audioRef.current = audio;
        audio.onended = () => setSpeaking(false);
        audio.onerror = () => setSpeaking(false);
        await audio.play();
      } else {
        setSpeaking(false);
      }
    } catch (err) {
      setSpeaking(false);
      setStatusMsg(err instanceof Error ? err.message : 'TTS unavailable.');
    }
  };

  const handleSend = async (textOverride?: string) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || busy) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await sendNpcDialogue({
        npcId,
        message: msg,
        history: [],
        context: {
          regionName: 'Sarvam AI Showcase',
          language,
          coins: 50,
          gateUnlocked: true,
          activeQuest: 'Demonstrate MĀYĀ Intelligence',
          heroClass,
          level: 3,
        },
      });
      setReply(res.reply);
      setSource(res.source);
      setInput('');
      if (autoVoice && res.reply) {
        void playVoice(res.reply);
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Dialogue error.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMic = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    setStatusMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          if (!base64) return;
          setBusy(true);
          try {
            const stt = await requestSpeechToText({
              audioBase64: base64,
              mimeType: blob.type || 'audio/webm',
              language,
            });
            if (stt.transcript) {
              setInput(stt.transcript);
              await handleSend(stt.transcript);
            } else {
              setStatusMsg('No speech detected. Please try again.');
            }
          } catch (err) {
            setStatusMsg(err instanceof Error ? err.message : 'STT failed.');
          } finally {
            setBusy(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setStatusMsg('Microphone permission denied or unavailable.');
    }
  };

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="dialogue-box" style={{ maxWidth: 680 }}>
        <div className="dialogue-header">
          <div>
            <div className="dialogue-name-row">
              <h2 className="dialogue-npc-name">Sarvam AI Live Showcase</h2>
              {source && (
                <span
                  className={`dialogue-source-badge ${
                    source === 'sarvam' ? 'is-live' : 'is-fallback'
                  }`}
                >
                  {source === 'sarvam' ? 'Sarvam-105B Live' : 'Offline Wisdom'}
                </span>
              )}
            </div>
            <p className="dialogue-npc-title">
              Multilingual NPC Conversations · Speech-to-Text · Text-to-Speech
            </p>
          </div>
          <div className="dialogue-header-actions">
            <button
              type="button"
              className={`dialogue-tab-btn ${autoVoice ? 'is-active' : ''}`}
              onClick={() => setAutoVoice((v) => !v)}
            >
              Auto-Voice: {autoVoice ? 'ON' : 'OFF'}
            </button>
            <button type="button" className="dialogue-close" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="showcase-controls">
          <label className="showcase-field">
            <span>NPC Character</span>
            <select
              className="hud-lang-select"
              value={npcId}
              onChange={(e) => setNpcId(e.target.value)}
            >
              {DEMO_NPCS.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} ({n.role})
                </option>
              ))}
            </select>
          </label>
          <label className="showcase-field">
            <span>Language (5 Supported)</span>
            <select
              className="hud-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="showcase-reply-box">
          <p className="dialogue-text">{reply}</p>
          <div className="showcase-voice-row">
            <button
              type="button"
              className="dialogue-chip"
              disabled={speaking}
              onClick={() => void playVoice(reply)}
            >
              {speaking ? 'Speaking...' : 'Play Voice Output (TTS)'}
            </button>
            <button
              type="button"
              className="dialogue-chip"
              onClick={() =>
                void handleSend('Tell me a secret about the Lost Realms and the Sky Guardian.')
              }
            >
              Sample Prompt
            </button>
          </div>
        </div>

        {statusMsg && (
          <p className="dialogue-hint" style={{ color: '#fca5a5', marginTop: 8 }}>
            {statusMsg}
          </p>
        )}

        <form
          className="dialogue-form"
          style={{ marginTop: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
        >
          <button
            type="button"
            className={`dialogue-mic-btn ${recording ? 'is-recording' : ''}`}
            onClick={() => void handleToggleMic()}
          >
            {recording ? 'Stop Mic' : 'Voice Input (STT)'}
          </button>
          <input
            type="text"
            className="dialogue-input"
            placeholder="Ask anything in any of the 5 languages..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
          />
          <button type="submit" className="dialogue-send-btn" disabled={busy}>
            {busy ? 'Thinking...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
