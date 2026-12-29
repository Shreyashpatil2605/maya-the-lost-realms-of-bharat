import type { LanguageCode } from '../types/game';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
];

export interface UiStrings {
  questsBtn: string;
  bagBtn: string;
  talkTab: string;
  riddleTab: string;
  closeEsc: string;
  send: string;
  speakHold: string;
  listening: string;
  transcribing: string;
  listenNpc: string;
  playingAudio: string;
  askPlaceholder: string;
  coinsLabel: string;
  questsLabel: string;
}

export const UI_STRINGS: Record<LanguageCode, UiStrings> = {
  en: {
    questsBtn: 'Quests [J]',
    bagBtn: 'Bag [I]',
    talkTab: 'Talk',
    riddleTab: 'Trial Riddle',
    closeEsc: 'Close [ESC]',
    send: 'Send',
    speakHold: 'Mic',
    listening: 'Listening...',
    transcribing: 'Transcribing...',
    listenNpc: 'Listen',
    playingAudio: 'Speaking...',
    askPlaceholder: 'Ask anything...',
    coinsLabel: 'Coins',
    questsLabel: 'Quests',
  },
  hi: {
    questsBtn: 'अभियान [J]',
    bagBtn: 'झोला [I]',
    talkTab: 'बातचीत',
    riddleTab: 'पहेली परीक्षा',
    closeEsc: 'बंद करें [ESC]',
    send: 'भेजें',
    speakHold: 'माइक',
    listening: 'सुन रहा है...',
    transcribing: 'लिखा जा रहा है...',
    listenNpc: 'सुनें',
    playingAudio: 'बोल रहे हैं...',
    askPlaceholder: 'कुछ भी पूछें...',
    coinsLabel: 'सिक्के',
    questsLabel: 'अभियान',
  },
  mr: {
    questsBtn: 'मोहीम [J]',
    bagBtn: 'पिशवी [I]',
    talkTab: 'संवाद',
    riddleTab: 'कोडे परीक्षा',
    closeEsc: 'बंद करा [ESC]',
    send: 'पाठवा',
    speakHold: 'माइक',
    listening: 'ऐकत आहे...',
    transcribing: 'लिहीत आहे...',
    listenNpc: 'ऐका',
    playingAudio: 'बोलत आहेत...',
    askPlaceholder: 'काहीही विचारा...',
    coinsLabel: 'नाणी',
    questsLabel: 'मोहीम',
  },
  ta: {
    questsBtn: 'பணிகள் [J]',
    bagBtn: 'பை [I]',
    talkTab: 'பேசு',
    riddleTab: 'புதிர் சோதனை',
    closeEsc: 'மூடு [ESC]',
    send: 'அனுப்பு',
    speakHold: 'மைக்',
    listening: 'கேட்கிறது...',
    transcribing: 'எழுதுகிறது...',
    listenNpc: 'கேள்',
    playingAudio: 'பேசுகிறது...',
    askPlaceholder: 'எதுவும் கேளுங்கள்...',
    coinsLabel: 'நாணயங்கள்',
    questsLabel: 'பணிகள்',
  },
  bn: {
    questsBtn: 'অভিযান [J]',
    bagBtn: 'থলে [I]',
    talkTab: 'কথা বলুন',
    riddleTab: 'ধাঁধার পরীক্ষা',
    closeEsc: 'বন্ধ [ESC]',
    send: 'পাঠান',
    speakHold: 'মাইক',
    listening: 'শুনছে...',
    transcribing: 'লেখা হচ্ছে...',
    listenNpc: 'শুনুন',
    playingAudio: 'বলছেন...',
    askPlaceholder: 'যেকোনো কিছু জিজ্ঞাসা করুন...',
    coinsLabel: 'মুদ্রা',
    questsLabel: 'অভিযান',
  },
};
