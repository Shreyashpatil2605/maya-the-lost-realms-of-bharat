import { useEffect, useRef, useState, type FormEvent } from 'react';
import { UI_STRINGS } from '../i18n/translations';
import {
  fetchNpcRiddle,
  requestSkillCheck,
  requestSpeechToText,
  requestTextToSpeech,
  sendNpcDialogue,
  submitBranchChoice,
  submitQuestBranch,
  submitRiddleAnswer,
  type BranchChoiceResponse,
  type DiscoveredQuestPayload,
  type QuestBranchResponse,
  type RiddleAnswerResponse,
  type SkillCheckResponse,
} from '../services/api';
import type {
  DialogueContext,
  DialogueMessage,
  NpcProfile,
  QuestEntry,
  RelationshipActionType,
  RiddleChallenge,
  SkillType,
} from '../types/game';

interface DialogueBoxProps {
  npc: NpcProfile;
  messages: DialogueMessage[];
  quests: QuestEntry[];
  herbCount?: number;
  context: DialogueContext;
  onAppendMessages: (
    npcId: string,
    newMessages: DialogueMessage[],
    memorySummary?: string,
  ) => void;
  onRiddleSolved: (result: RiddleAnswerResponse) => void;
  onHiddenQuestDiscovered?: (quest: DiscoveredQuestPayload) => void;
  onQuestBranchResolved?: (res: QuestBranchResponse) => void;
  onSkillCheckResult?: (
    npcId: string,
    skill: SkillType,
    success: boolean,
    isCritFail: boolean,
  ) => void;
  onRelationshipAction?: (
    npcId: string,
    actionType: RelationshipActionType,
    actionKey?: string,
  ) => Promise<boolean>;
  onBranchChosen?: (res: BranchChoiceResponse) => void;
  onBuyHerb?: (costCoins: number) => boolean;
  onBuyGear?: (
    gearId: 'iron_talwar' | 'agni_staff' | 'bronze_kavach' | 'surya_blade' | 'echo_amulet',
    costCoins: number,
  ) => boolean;
  onClose: () => void;
}

const NPC_BRANCH_CHOICES: Record<
  string,
  {
    questId: string;
    prompt: string;
    requiresDiscovery?: boolean;
    options: Array<{ id: string; label: string; tone: 'good' | 'bold' }>;
  }
> = {
  sage_veda: {
    questId: 'quest_temple_echoes_branch',
    prompt: 'Echoes of the Reverse Seal:',
    options: [
      { id: 'purify', label: 'Purify the Pillars (+25 Coins, +40 XP)', tone: 'good' },
      { id: 'siphon', label: 'Siphon Dark Echoes (+40 Coins)', tone: 'bold' },
    ],
  },
  nomad_tariq: {
    questId: 'quest_desert_pact',
    prompt: 'Sands of the Forgotten Pact:',
    options: [
      { id: 'protect_oasis', label: 'Defend Oasis (+30 Coins & Herb)', tone: 'good' },
      { id: 'raid_cache', label: 'Loot Relic Cache (+45 Coins)', tone: 'bold' },
    ],
  },
  kavi_mira: {
    questId: 'hidden_lotus_whisper',
    prompt: 'Hidden Quest — Whispers Beneath the Lotus:',
    requiresDiscovery: true,
    options: [
      { id: 'offer_marigold', label: 'Offer Marigolds (+20 Coins & Herb)', tone: 'good' },
      { id: 'dismiss_omen', label: 'Dismiss the Omen', tone: 'bold' },
    ],
  },
  lohar_vikram: {
    questId: 'hidden_ancients_forge',
    prompt: 'Hidden Quest — Embers of the Old Masons:',
    requiresDiscovery: true,
    options: [
      { id: 'rekindle', label: 'Rekindle Ancient Embers (+25 Coins, +40 XP)', tone: 'good' },
      { id: 'quench', label: 'Quench Embers (+10 Coins)', tone: 'bold' },
    ],
  },
};

const QUICK_PROMPTS = [
  'Tell me about this village.',
  'How do I open the North Gate?',
  'Any hints for my journey?',
];

export function DialogueBox({
  npc,
  messages,
  quests,
  herbCount = 0,
  context,
  onAppendMessages,
  onRiddleSolved,
  onHiddenQuestDiscovered,
  onQuestBranchResolved,
  onSkillCheckResult,
  onRelationshipAction,
  onBranchChosen,
  onBuyHerb,
  onBuyGear,
  onClose,
}: DialogueBoxProps) {
  const strings = UI_STRINGS[context.language];
  const [mode, setMode] = useState<'chat' | 'riddle' | 'roll'>('chat');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [lastSource, setLastSource] = useState<'sarvam' | 'fallback' | null>(null);
  const [rollResult, setRollResult] = useState<SkillCheckResponse | null>(null);

  // Voice states
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [autoVoice, setAutoVoice] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Riddle states
  const [riddle, setRiddle] = useState<RiddleChallenge | null>(null);
  const [riddleAnswer, setRiddleAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [riddleFeedback, setRiddleFeedback] = useState<string | null>(null);
  const [riddleSolved, setRiddleSolved] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      audioRef.current?.pause();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [onClose]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const playNpcVoice = async (text: string, idx: number) => {
    try {
      audioRef.current?.pause();
      setSpeakingIdx(idx);
      const res = await requestTextToSpeech({
        text,
        language: context.language,
        npcId: npc.id,
      });
      if (!res.available || !res.audioBase64) {
        if (res.error) setErrorText(res.error);
        setSpeakingIdx(null);
        return;
      }
      const audio = new Audio(`data:${res.mimeType};base64,${res.audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setSpeakingIdx(null);
      audio.onerror = () => setSpeakingIdx(null);
      await audio.play();
    } catch {
      setSpeakingIdx(null);
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setErrorText(null);
    setInput('');
    const userMsg: DialogueMessage = { role: 'user', content: trimmed };
    onAppendMessages(npc.id, [userMsg]);
    setLoading(true);

    try {
      const historyForApi = [...messages, userMsg].slice(-3);
      const data = await sendNpcDialogue({
        npcId: npc.id,
        message: trimmed,
        history: historyForApi,
        context,
      });
      setLastSource(data.source);
      const replyIdx = messages.length + 1;
      onAppendMessages(
        npc.id,
        [{ role: 'assistant', content: data.reply, source: data.source }],
        data.memorySummary,
      );
      if (data.discoveredQuest) {
        onHiddenQuestDiscovered?.(data.discoveredQuest);
      }
      if (autoVoice) {
        void playNpcVoice(data.reply, replyIdx);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to reach village spirits.';
      setErrorText(msg);
      onAppendMessages(npc.id, [
        {
          role: 'assistant',
          content:
            'The winds are quiet right now, traveler. Stay vigilant and explore the village paths.',
          source: 'fallback',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorText('Voice recording is not supported in this browser. Please type instead.');
      return;
    }

    setErrorText(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size < 200) return;

        setTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = String(reader.result || '');
              resolve(result.split(',')[1] || '');
            };
            reader.onerror = () => reject(new Error('Failed to read audio'));
            reader.readAsDataURL(blob);
          });

          const stt = await requestSpeechToText({
            audioBase64: base64,
            mimeType,
            language: context.language,
          });
          if (!stt.available) {
            setErrorText(stt.error || 'Voice transcription unavailable.');
          } else if (stt.transcript) {
            setInput(stt.transcript);
          } else {
            setErrorText('No speech detected. Try again or type your message.');
          }
        } catch {
          setErrorText('Voice transcription failed. Please type your message.');
        } finally {
          setTranscribing(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setErrorText('Microphone permission denied. Please type your message instead.');
    }
  };

  const handleOpenRiddle = async () => {
    setMode('riddle');
    if (riddle) return;
    setLoading(true);
    setErrorText(null);
    setRiddleFeedback(null);
    setShowHint(false);
    try {
      const challenge = await fetchNpcRiddle(npc.id, context.language);
      setRiddle(challenge);
      setLastSource(challenge.source);
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Could not load trial riddle.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRiddleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!riddle || !riddleAnswer.trim() || loading) return;
    setLoading(true);
    setErrorText(null);

    try {
      const res = await submitRiddleAnswer(riddle.riddleId, riddleAnswer.trim());
      setRiddleFeedback(res.feedback);
      if (res.correct) {
        setRiddleSolved(true);
        onRiddleSolved(res);
      }
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Could not verify answer.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleSkillRoll = async (skill: SkillType) => {
    if (loading) return;
    setLoading(true);
    setErrorText(null);
    try {
      const res = await requestSkillCheck({
        npcId: npc.id,
        skill,
        heroClass: context.heroClass || 'yodha',
        language: context.language,
      });
      setRollResult(res);
      setLastSource(res.source);
      onSkillCheckResult?.(npc.id, skill, res.success, res.isCritFail);
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Unable to roll skill check.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChooseOath = async (choice: 'mercy' | 'valor') => {
    if (loading || context.storyFlags?.oathChoice) return;
    setLoading(true);
    setErrorText(null);
    try {
      const res = await submitBranchChoice({
        choice,
        heroClass: context.heroClass || 'yodha',
        language: context.language,
      });
      setLastSource(res.source);
      onBranchChosen?.(res);
      onAppendMessages(npc.id, [
        { role: 'assistant', content: res.narration, source: res.source },
      ]);
      setMode('chat');
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Failed to record oath.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuestBranch = async (questId: string, optionId: string) => {
    if (loading) return;
    setLoading(true);
    setErrorText(null);
    try {
      const res = await submitQuestBranch({
        questId,
        optionId,
        language: context.language,
      });
      setLastSource(res.source);
      onQuestBranchResolved?.(res);
      onAppendMessages(npc.id, [
        { role: 'assistant', content: res.narration, source: res.source },
      ]);
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Failed to resolve quest choice.',
      );
    } finally {
      setLoading(false);
    }
  };

  const activeBranchDef = NPC_BRANCH_CHOICES[npc.id];
  const branchQuestState = activeBranchDef
    ? quests.find((q) => q.id === activeBranchDef.questId)
    : undefined;
  const showBranchChoices =
    Boolean(activeBranchDef) &&
    (!activeBranchDef.requiresDiscovery || Boolean(branchQuestState)) &&
    (!branchQuestState ||
      (branchQuestState.status !== 'completed' &&
        branchQuestState.status !== 'failed' &&
        !branchQuestState.completed));

  const relScore = context.relationship?.score ?? 0;
  const isHostile = relScore <= -51;
  const hasDiscount = relScore >= 25;
  const priceOf = (base: number) => (hasDiscount ? Math.round(base * 0.8) : base);
  const worldFlags = context.worldState?.flags || {};
  const herbCost = priceOf(20);
  const talwarCost = priceOf(30);
  const kavachCost = priceOf(35);
  const staffCost = priceOf(30);
  const suryaCost = priceOf(55);
  const echoCost = priceOf(45);

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="dialogue-box">
        <div className="dialogue-header">
          <div>
            <div className="dialogue-name-row">
              <h2 className="dialogue-npc-name">{npc.name}</h2>
              {context.relationship && (
                <span
                  className={`dialogue-source-badge ${
                    context.relationship.score < 0 ? 'is-fallback' : 'is-live'
                  }`}
                >
                  {context.relationship.level} (
                  {context.relationship.score >= 0
                    ? `+${context.relationship.score}`
                    : context.relationship.score}
                  )
                </span>
              )}
              {context.npcMemory && context.npcMemory.interactions > 0 && (
                <span className="dialogue-source-badge is-live">
                  Remembers ({context.npcMemory.interactions})
                </span>
              )}
              {lastSource && (
                <span
                  className={`dialogue-source-badge ${
                    lastSource === 'sarvam' ? 'is-live' : 'is-fallback'
                  }`}
                >
                  {lastSource === 'sarvam' ? 'Sarvam-105B' : 'Offline Wisdom'}
                </span>
              )}
            </div>
            <p className="dialogue-npc-title">{npc.title}</p>
          </div>

          <div className="dialogue-header-actions">
            <button
              type="button"
              className={`dialogue-tab-btn ${autoVoice ? 'is-active' : ''}`}
              title="Auto-play NPC voice replies"
              onClick={() => setAutoVoice((v) => !v)}
            >
              Voice: {autoVoice ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className={`dialogue-tab-btn ${mode === 'chat' ? 'is-active' : ''}`}
              onClick={() => setMode('chat')}
            >
              {strings.talkTab}
            </button>
            <button
              type="button"
              className={`dialogue-tab-btn ${mode === 'riddle' ? 'is-active' : ''}`}
              onClick={() => void handleOpenRiddle()}
            >
              {strings.riddleTab}
            </button>
            <button
              type="button"
              className={`dialogue-tab-btn ${mode === 'roll' ? 'is-active' : ''}`}
              onClick={() => setMode('roll')}
            >
              d20 Check
            </button>
            <button
              type="button"
              className="dialogue-close-btn"
              onClick={onClose}
            >
              {strings.closeEsc}
            </button>
          </div>
        </div>

        {mode === 'chat' ? (
          <>
            <div className="dialogue-messages" ref={scrollRef}>
              {messages.map((msg, idx) => (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`dialogue-bubble ${
                    msg.role === 'user' ? 'is-user' : 'is-npc'
                  }`}
                >
                  <div className="dialogue-bubble-top">
                    <span className="dialogue-speaker">
                      {msg.role === 'user' ? 'You' : npc.name}
                    </span>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        className="dialogue-tts-btn"
                        onClick={() => void playNpcVoice(msg.content, idx)}
                      >
                        {speakingIdx === idx ? strings.playingAudio : strings.listenNpc}
                      </button>
                    )}
                  </div>
                  <p className="dialogue-text">{msg.content}</p>
                </div>
              ))}
              {loading && (
                <div className="dialogue-bubble is-npc is-loading">
                  <span className="dialogue-speaker">{npc.name}</span>
                  <p className="dialogue-text">Thinking...</p>
                </div>
              )}
            </div>

            {errorText && <p className="dialogue-error">{errorText}</p>}

            <div className="dialogue-chips">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="dialogue-chip"
                  disabled={loading}
                  onClick={() => void sendMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
              {(npc.id === 'merchant_kael' || npc.id === 'jyotishi_tara') &&
                onBuyHerb &&
                (isHostile ? (
                  <span className="dialogue-error" style={{ margin: 0 }}>
                    Shop Refused (Hostile)
                  </span>
                ) : (
                  <button
                    type="button"
                    className="dialogue-chip"
                    style={{ borderColor: '#22c55e', color: '#86efac' }}
                    disabled={context.coins < herbCost}
                    onClick={() => {
                      const ok = onBuyHerb(herbCost);
                      if (ok) {
                        onAppendMessages(npc.id, [
                          {
                            role: 'assistant',
                            content:
                              'Pleasure doing business! A fresh Healing Herb has been added to your satchel.',
                            source: 'fallback',
                          },
                        ]);
                      }
                    }}
                  >
                    Buy Healing Herb ({herbCost} Coins{hasDiscount ? ' -20%' : ''})
                  </button>
                ))}
              {npc.id === 'lohar_vikram' &&
                onBuyGear &&
                (isHostile ? (
                  <span className="dialogue-error" style={{ margin: 0 }}>
                    Forge Refused (Hostile)
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      className="dialogue-chip"
                      style={{ borderColor: '#f59e0b', color: '#fde047' }}
                      disabled={context.coins < talwarCost}
                      onClick={() => {
                        if (onBuyGear('iron_talwar', talwarCost)) {
                          onAppendMessages(npc.id, [
                            {
                              role: 'assistant',
                              content:
                                'Take this Iron Talwar! Equip it in your Bag [I] for +2 Attack and +4 Damage.',
                              source: 'fallback',
                            },
                          ]);
                        }
                      }}
                    >
                      Forge Iron Talwar ({talwarCost} Coins{hasDiscount ? ' -20%' : ''})
                    </button>
                    <button
                      type="button"
                      className="dialogue-chip"
                      style={{ borderColor: '#38bdf8', color: '#bae6fd' }}
                      disabled={context.coins < kavachCost}
                      onClick={() => {
                        if (onBuyGear('bronze_kavach', kavachCost)) {
                          onAppendMessages(npc.id, [
                            {
                              role: 'assistant',
                              content:
                                'A sturdy Bronze Kavach! Equip it in your Bag [I] for +2 AC and +12 Max HP.',
                              source: 'fallback',
                            },
                          ]);
                        }
                      }}
                    >
                      Forge Bronze Kavach ({kavachCost} Coins{hasDiscount ? ' -20%' : ''})
                    </button>
                    {relScore >= 50 && (
                      <button
                        type="button"
                        className="dialogue-chip"
                        style={{ borderColor: '#fbbf24', color: '#fef08a' }}
                        disabled={context.coins < suryaCost}
                        onClick={() => {
                          if (onBuyGear('surya_blade', suryaCost)) {
                            onAppendMessages(npc.id, [
                              {
                                role: 'assistant',
                                content:
                                  'You earned the Surya Blade! Equip it in your Bag [I] for +3 Attack and +8 Damage.',
                                source: 'fallback',
                              },
                            ]);
                          }
                        }}
                      >
                        Exclusive: Surya Blade ({suryaCost} Coins)
                      </button>
                    )}
                  </>
                ))}
              {npc.id === 'merchant_kael' &&
                onBuyGear &&
                !isHostile && (
                  <>
                    <button
                      type="button"
                      className="dialogue-chip"
                      style={{ borderColor: '#f59e0b', color: '#fde047' }}
                      disabled={context.coins < staffCost}
                      onClick={() => {
                        if (onBuyGear('agni_staff', staffCost)) {
                          onAppendMessages(npc.id, [
                            {
                              role: 'assistant',
                              content:
                                'The Agni Mantra Staff is yours! Equip it in your Bag [I] for +2 Attack and +5 Damage.',
                              source: 'fallback',
                            },
                          ]);
                        }
                      }}
                    >
                      Buy Agni Mantra Staff ({staffCost} Coins{hasDiscount ? ' -20%' : ''})
                    </button>
                    {worldFlags.temple_purified && (
                      <button
                        type="button"
                        className="dialogue-chip"
                        style={{ borderColor: '#38bdf8', color: '#bae6fd' }}
                        disabled={context.coins < echoCost}
                        onClick={() => {
                          if (onBuyGear('echo_amulet', echoCost)) {
                            onAppendMessages(npc.id, [
                              {
                                role: 'assistant',
                                content:
                                  'Since you purified the Temple, this Echo Amulet is unlocked! (+2 AC, +18 Max HP)',
                                source: 'fallback',
                              },
                            ]);
                          }
                        }}
                      >
                        Unlocked: Echo Amulet ({echoCost} Coins)
                      </button>
                    )}
                  </>
                )}
              {onRelationshipAction && herbCount > 0 && (
                <button
                  type="button"
                  className="dialogue-chip"
                  style={{ borderColor: '#22c55e', color: '#86efac' }}
                  disabled={loading}
                  onClick={() => {
                    void onRelationshipAction(npc.id, 'gift_herb').then((ok) => {
                      if (ok) {
                        onAppendMessages(npc.id, [
                          {
                            role: 'assistant',
                            content: `${npc.name} accepts your Healing Herb gratefully. "Your kindness will not be forgotten, traveler."`,
                            source: 'fallback',
                          },
                        ]);
                      }
                    });
                  }}
                >
                  Gift Healing Herb (+10 Trust)
                </button>
              )}
              {onRelationshipAction && (
                <button
                  type="button"
                  className="dialogue-chip"
                  style={{ borderColor: '#ef4444', color: '#fca5a5' }}
                  disabled={loading}
                  onClick={() => {
                    void onRelationshipAction(npc.id, 'steal_attempt').then(
                      (ok) => {
                        if (ok) {
                          onAppendMessages(npc.id, [
                            {
                              role: 'assistant',
                              content: `${npc.name} catches your hand near their pouch! "Thief! Do not test my patience again!"`,
                              source: 'fallback',
                            },
                          ]);
                        }
                      },
                    );
                  }}
                >
                  Attempt Pickpocket (-20 Trust)
                </button>
              )}
            </div>

            {showBranchChoices && activeBranchDef && (
              <div style={{ marginBottom: 8 }}>
                <p className="dialogue-npc-title" style={{ marginBottom: 4 }}>
                  {activeBranchDef.prompt}
                </p>
                <div className="dialogue-chips">
                  {activeBranchDef.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="dialogue-chip"
                      style={{
                        borderColor: opt.tone === 'good' ? '#22c55e' : '#f59e0b',
                        color: opt.tone === 'good' ? '#86efac' : '#fde047',
                      }}
                      disabled={loading}
                      onClick={() =>
                        void handleQuestBranch(activeBranchDef.questId, opt.id)
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form className="dialogue-form" onSubmit={handleSubmit}>
              <button
                type="button"
                className={`dialogue-mic-btn ${recording ? 'is-recording' : ''}`}
                disabled={loading || transcribing}
                onClick={() => void toggleRecording()}
              >
                {recording
                  ? strings.listening
                  : transcribing
                    ? strings.transcribing
                    : strings.speakHold}
              </button>
              <input
                ref={inputRef}
                type="text"
                className="dialogue-input"
                value={input}
                maxLength={400}
                disabled={loading || transcribing}
                placeholder={strings.askPlaceholder}
                onChange={(e) => setInput(e.target.value)}
              />
              <button
                type="submit"
                className="dialogue-continue-btn"
                disabled={loading || transcribing || !input.trim()}
              >
                {loading ? '...' : strings.send}
              </button>
            </form>
          </>
        ) : mode === 'roll' ? (
          <div className="riddle-panel">
            <p className="dialogue-npc-title">
              Roll a D20 ability check with the AI Dungeon Master to uncover
              hidden insights from {npc.name}:
            </p>
            <div className="dialogue-chips">
              <button
                type="button"
                className="dialogue-chip"
                disabled={loading}
                onClick={() => void handleSkillRoll('persuasion')}
              >
                Roll Persuasion (DC 12)
              </button>
              <button
                type="button"
                className="dialogue-chip"
                disabled={loading}
                onClick={() => void handleSkillRoll('insight')}
              >
                Roll Insight (DC 11)
              </button>
              <button
                type="button"
                className="dialogue-chip"
                disabled={loading}
                onClick={() => void handleSkillRoll('lore')}
              >
                Roll Lore (DC 13)
              </button>
            </div>
            {loading && (
              <p className="dialogue-text">Rolling d20 & consulting DM...</p>
            )}
            {rollResult && !loading && (
              <div
                className={`riddle-feedback ${
                  rollResult.success ? 'is-success' : 'is-warn'
                }`}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  d20: {rollResult.d20} + {rollResult.modifier} ={' '}
                  {rollResult.total} (DC {rollResult.dc}) —{' '}
                  {rollResult.isCritSuccess
                    ? 'NATURAL 20!'
                    : rollResult.isCritFail
                      ? 'CRITICAL FAIL!'
                      : rollResult.success
                        ? 'SUCCESS'
                        : 'FAILED'}
                </div>
                <div>{rollResult.narration}</div>
              </div>
            )}
            {npc.id === 'elder_aranya' && !context.storyFlags?.oathChoice && (
              <div style={{ marginTop: 8 }}>
                <p className="dialogue-npc-title" style={{ marginBottom: 6 }}>
                  Branching Campaign Oath (Choose Once):
                </p>
                <div className="dialogue-chips">
                  <button
                    type="button"
                    className="dialogue-chip"
                    style={{ borderColor: '#22c55e', color: '#86efac' }}
                    disabled={loading}
                    onClick={() => void handleChooseOath('mercy')}
                  >
                    Swear Oath of Compassion (+15 Coins & Herb)
                  </button>
                  <button
                    type="button"
                    className="dialogue-chip"
                    style={{ borderColor: '#f59e0b', color: '#fde047' }}
                    disabled={loading}
                    onClick={() => void handleChooseOath('valor')}
                  >
                    Swear Oath of Valor (+25 Coins)
                  </button>
                </div>
              </div>
            )}
            {errorText && <p className="dialogue-error">{errorText}</p>}
          </div>
        ) : (
          <div className="riddle-panel">
            {loading && !riddle ? (
              <p className="dialogue-text">Summoning trial riddle...</p>
            ) : riddle ? (
              <>
                <div className="dialogue-bubble is-npc">
                  <span className="dialogue-speaker">{npc.name}’s Trial</span>
                  <p className="dialogue-text">{riddle.question}</p>
                </div>

                {showHint && (
                  <p className="riddle-hint">Hint: {riddle.hint}</p>
                )}

                {riddleFeedback && (
                  <p
                    className={`riddle-feedback ${
                      riddleSolved ? 'is-success' : 'is-warn'
                    }`}
                  >
                    {riddleFeedback}
                  </p>
                )}

                {errorText && <p className="dialogue-error">{errorText}</p>}

                <div className="dialogue-chips">
                  <button
                    type="button"
                    className="dialogue-chip"
                    onClick={() => setShowHint((prev) => !prev)}
                  >
                    {showHint ? 'Hide Hint' : 'Show Hint'}
                  </button>
                </div>

                {!riddleSolved && (
                  <form className="dialogue-form" onSubmit={handleRiddleSubmit}>
                    <input
                      type="text"
                      className="dialogue-input"
                      value={riddleAnswer}
                      maxLength={120}
                      disabled={loading}
                      placeholder="Type your answer..."
                      onChange={(e) => setRiddleAnswer(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="dialogue-continue-btn"
                      disabled={loading || !riddleAnswer.trim()}
                    >
                      {loading ? '...' : 'Answer'}
                    </button>
                  </form>
                )}
              </>
            ) : (
              <p className="dialogue-error">
                {errorText || 'No riddle available.'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
