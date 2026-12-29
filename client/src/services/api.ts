import type {
  DialogueContext,
  DialogueMessage,
  HeroClassId,
  LanguageCode,
  NpcRelationshipRecord,
  RelationshipActionType,
  RelationshipLevel,
  RiddleChallenge,
  SkillType,
  StoryEnding,
  WorldState,
} from '../types/game';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim();
export const API_BASE_URL = RAW_API_BASE.replace(/\/+$/, '');

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}

export interface DiscoveredQuestPayload {
  questId: string;
  npcId: string;
  title: string;
  description: string;
  objective: string;
  rewardCoins: number;
}

export interface DialogueApiResponse {
  npcId: string;
  reply: string;
  memorySummary?: string;
  discoveredQuest?: DiscoveredQuestPayload | null;
  source: 'sarvam' | 'fallback';
  model: string;
  timestamp: number;
}

export interface RiddleAnswerResponse {
  correct: boolean;
  alreadySolved: boolean;
  feedback: string;
  questId: string;
  reward: {
    coins: number;
    item?: { id: string; name: string; type: 'key' | 'relic' | 'consumable' };
    unlocksGate?: boolean;
  } | null;
}

export interface DynamicSideQuestResponse {
  title: string;
  description: string;
  objective: string;
  rewardCoins: number;
  source: 'sarvam' | 'fallback';
}

export async function sendNpcDialogue(params: {
  npcId: string;
  message: string;
  history: DialogueMessage[];
  context: DialogueContext;
}): Promise<DialogueApiResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 14000);

  try {
    const res = await fetch(apiUrl('/api/dialogue'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || `Server error (${res.status})`);
    }

    return (await res.json()) as DialogueApiResponse;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function fetchNpcRiddle(
  npcId: string,
  language: LanguageCode = 'en',
): Promise<RiddleChallenge> {
  const res = await fetch(apiUrl('/api/quests/riddle'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ npcId, language }),
  });
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || 'Could not fetch riddle');
  }
  return (await res.json()) as RiddleChallenge;
}

export async function submitRiddleAnswer(
  riddleId: string,
  answer: string,
): Promise<RiddleAnswerResponse> {
  const res = await fetch(apiUrl('/api/quests/riddle/answer'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ riddleId, answer }),
  });
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || 'Could not validate answer');
  }
  return (await res.json()) as RiddleAnswerResponse;
}

export async function fetchDynamicSideQuest(
  regionId = 'forgotten_village',
  language: LanguageCode = 'en',
): Promise<DynamicSideQuestResponse> {
  const res = await fetch(apiUrl('/api/quests/side-quest'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ regionId, language }),
  });
  if (!res.ok) {
    throw new Error('Could not generate side quest');
  }
  return (await res.json()) as DynamicSideQuestResponse;
}

export interface TtsResponse {
  available: boolean;
  audioBase64: string | null;
  mimeType: string;
  error?: string;
}

export interface SttResponse {
  available: boolean;
  transcript: string;
  error?: string;
}

export async function requestTextToSpeech(params: {
  text: string;
  language: LanguageCode;
  npcId: string;
}): Promise<TtsResponse> {
  const res = await fetch(apiUrl('/api/speech/tts'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error('Voice synthesis failed');
  }
  return (await res.json()) as TtsResponse;
}

export async function requestSpeechToText(params: {
  audioBase64: string;
  mimeType: string;
  language: LanguageCode;
}): Promise<SttResponse> {
  const res = await fetch(apiUrl('/api/speech/stt'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error('Speech recognition failed');
  }
  return (await res.json()) as SttResponse;
}

export interface SkillCheckResponse {
  skill: SkillType;
  d20: number;
  modifier: number;
  total: number;
  dc: number;
  success: boolean;
  isCritSuccess: boolean;
  isCritFail: boolean;
  narration: string;
  source: 'sarvam' | 'fallback';
}

export async function requestSkillCheck(params: {
  npcId: string;
  skill: SkillType;
  heroClass: HeroClassId;
  language: LanguageCode;
}): Promise<SkillCheckResponse> {
  const res = await fetch(apiUrl('/api/dm/skill-check'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error('Dungeon Master check failed');
  }
  return (await res.json()) as SkillCheckResponse;
}

export interface BranchChoiceResponse {
  choice: 'mercy' | 'valor';
  title: string;
  narration: string;
  source: 'sarvam' | 'fallback';
  reward: {
    coins: number;
    item: { id: string; name: string; type: 'consumable' } | null;
  };
}

export async function submitBranchChoice(params: {
  choice: 'mercy' | 'valor';
  heroClass: HeroClassId;
  language: LanguageCode;
}): Promise<BranchChoiceResponse> {
  const res = await fetch(apiUrl('/api/dm/branch-choice'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error('Failed to record oath choice');
  }
  return (await res.json()) as BranchChoiceResponse;
}

export async function fetchEncounterNarration(params: {
  event: 'arena_victory' | 'arena_defeat';
  heroClass: HeroClassId;
  language: LanguageCode;
}): Promise<{ narration: string; source: 'sarvam' | 'fallback' }> {
  const res = await fetch(apiUrl('/api/dm/encounter-narration'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    return {
      narration: 'The battle echoes across the Lost Realms.',
      source: 'fallback',
    };
  }
  return (await res.json()) as { narration: string; source: 'sarvam' | 'fallback' };
}

export interface QuestBranchResponse {
  questId: string;
  npcId: string;
  title: string;
  status: 'completed' | 'failed';
  outcomeLabel: string;
  narration: string;
  source: 'sarvam' | 'fallback';
  reward: {
    coins: number;
    xp: number;
    item: { id: string; name: string; type: 'consumable' } | null;
  };
}

export async function submitQuestBranch(params: {
  questId: string;
  optionId: string;
  language: LanguageCode;
}): Promise<QuestBranchResponse> {
  const res = await fetch(apiUrl('/api/quests/branch'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error('Failed to resolve quest choice');
  }
  return (await res.json()) as QuestBranchResponse;
}

export interface TrustUnlockQuest {
  questId: string;
  npcId: string;
  minScore: number;
  title: string;
  description: string;
  objective: string;
  rewardCoins: number;
}

export interface RelationshipActionResponse {
  npcId: string;
  npcName: string;
  applied: boolean;
  reason?: string;
  delta: number;
  previousLevel?: RelationshipLevel;
  record: NpcRelationshipRecord;
  newlyUnlockedQuests: TrustUnlockQuest[];
}

export async function applyRelationshipAction(params: {
  npcId: string;
  actionType: RelationshipActionType;
  actionKey?: string;
  currentRecord?: NpcRelationshipRecord;
}): Promise<RelationshipActionResponse> {
  const res = await fetch(apiUrl('/api/relationships/action'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || 'Relationship update failed');
  }
  return (await res.json()) as RelationshipActionResponse;
}

export interface WorldEventResponse {
  applied: boolean;
  worldState: WorldState;
  banner: string | null;
}

export async function triggerWorldEvent(params: {
  eventId: string;
  currentWorldState?: WorldState;
}): Promise<WorldEventResponse> {
  const res = await fetch(apiUrl('/api/world/event'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error('World event update failed');
  }
  return (await res.json()) as WorldEventResponse;
}

export async function evaluateEnding(params: {
  worldState: WorldState;
  relationships: Record<string, NpcRelationshipRecord>;
  completedQuests: number;
}): Promise<StoryEnding> {
  const res = await fetch(apiUrl('/api/world/ending'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    return {
      endingId: 'balanced',
      title: 'Balanced Ending — The Quiet Compromise',
      subtitle: 'Peace preserved through hard choices',
      summary:
        'You defeated the Sky Guardian and restored balance across the four realms of Bharat.',
      accentColor: '#fbbf24',
    };
  }
  return (await res.json()) as StoryEnding;
}

export interface ExplorationCheckResult {
  skill: string;
  d20: number;
  modifier: number;
  total: number;
  dc: number;
  success: boolean;
  isCritSuccess: boolean;
  isCritFail: boolean;
  narration: string;
  source: 'sarvam' | 'fallback';
}

export async function performExplorationCheck(payload: {
  targetName: string;
  skill: string;
  dc: number;
  heroClass: string;
  language: string;
}): Promise<ExplorationCheckResult> {
  try {
    const res = await fetch(apiUrl('/api/dm/explore-check'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return (await res.json()) as ExplorationCheckResult;
    }
  } catch {
    // Offline fallback below
  }

  const d20 = Math.floor(Math.random() * 20) + 1;
  const modifier = payload.heroClass === 'vanara_scout' ? 3 : payload.heroClass === 'rishi' ? 2 : 1;
  const total = d20 + modifier;
  const isCritSuccess = d20 === 20;
  const isCritFail = d20 === 1;
  const success = isCritSuccess || (!isCritFail && total >= payload.dc);
  return {
    skill: payload.skill,
    d20,
    modifier,
    total,
    dc: payload.dc,
    success,
    isCritSuccess,
    isCritFail,
    narration: success
      ? `Your ${payload.skill} check (${total} vs DC ${payload.dc}) uncovers ${payload.targetName}!`
      : `Your ${payload.skill} check (${total} vs DC ${payload.dc}) falls short at ${payload.targetName}.`,
    source: 'fallback',
  };
}
