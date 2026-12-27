export type DeckId = 'A' | 'B';

export type CrossfadeCurve = 'equal-power' | 'linear' | 'smooth';

export type SynthPresetId =
  | 'anthem_fanfare'
  | 'opening_prayer'
  | 'announcement_chime'
  | 'instrumental_praise'
  | 'awarding_noble'
  | 'drum_roll'
  | 'drum_roll_award'
  | 'winner_sting'
  | 'winner_bg'
  | 'stage_ambient'
  | 'guest_breeze'
  | 'beat_groove'
  | 'dance_pulse'
  | 'waka_bounce'
  | 'havey_intro'
  | 'joke_rimshot'
  | 'qa_tension'
  | 'chacha_groove'
  | 'aura_riser'
  | 'sad_piano'
  | 'rampa_catwalk'
  | 'happy_upbeat'
  | 'host_intro_stab'
  | 'host_back_bed'
  | 'judges_intro'
  | 'party_drop'
  | 'retro_disco'
  | 'wedding_march'
  | 'birthday_joy'
  | 'kids_bounce'
  | 'fashion_house'
  | 'beach_tropical'
  | 'christmas_bells'
  | 'countdown_beep'
  | 'crowd_cheer'
  | 'airhorn_drop';

export interface SynthPresetMeta {
  id: SynthPresetId;
  name: string;
  category: string;
  durationSec: number;
  defaultLoop: boolean;
}

export interface CuePad {
  id: string;
  label: string;
  sublabel?: string;
  bgColor: string;
  textColor: string;
  sourceType: 'synth' | 'file';
  synthPresetId?: SynthPresetId;
  audioBlobKey?: string;
  fileName?: string;
  durationSec: number;
  volume: number; // 0 to 1
  loop: boolean;
  hotkey?: string;
  cueNote?: string;
}

export interface CueBank {
  id: string;
  name: string;
  shortLabel: string;
  row: 1 | 2;
  pads: CuePad[];
}

export interface ShowSettings {
  masterVolume: number; // 0 to 1
  alternateMode: boolean;
  fadeInSec: number;
  fadeOutSec: number;
  crossfadeCurve: CrossfadeCurve;
  gridColumns: 6 | 8 | 10;
  activeBankId: string;
  editMode: boolean;
  showHotkeys: boolean;
  autoLoopBeds: boolean;
}

export interface ShowData {
  version: number;
  showName: string;
  updatedAt: string;
  settings: ShowSettings;
  banks: CueBank[];
}

export interface DeckRuntime {
  deckId: DeckId;
  padId: string | null;
  bankId: string | null;
  label: string;
  bgColor: string;
  sourceType: 'synth' | 'file' | null;
  isPlaying: boolean;
  isPaused: boolean;
  isFadingOut: boolean;
  currentTime: number;
  duration: number;
  loop: boolean;
  volume: number;
}

export interface PadColorSwatch {
  name: string;
  bg: string;
  text: string;
}

export const PAD_COLOR_SWATCHES: PadColorSwatch[] = [
  { name: 'Crimson Red', bg: '#DC1414', text: '#FFFFFF' },
  { name: 'Deep Red', bg: '#B91C1C', text: '#FEF08A' },
  { name: 'Pitch Black', bg: '#09090D', text: '#FFFFFF' },
  { name: 'Emerald Green', bg: '#00E624', text: '#052E16' },
  { name: 'Stage Green', bg: '#16C746', text: '#052E16' },
  { name: 'Mint BG', bg: '#73E673', text: '#052E16' },
  { name: 'Electric Blue', bg: '#0008FF', text: '#FFFFFF' },
  { name: 'Royal Navy', bg: '#000080', text: '#FFFFFF' },
  { name: 'Sky Pulse', bg: '#1D7EFF', text: '#FFFFFF' },
  { name: 'Bright Cyan', bg: '#00EFEF', text: '#042F2E' },
  { name: 'Praise Yellow', bg: '#F5E600', text: '#18181B' },
  { name: 'Safety Orange', bg: '#F97316', text: '#18181B' },
  { name: 'Award Amber', bg: '#FF9100', text: '#18181B' },
  { name: 'Coral Intro', bg: '#DF7857', text: '#18181B' },
  { name: 'Rose Drum', bg: '#F29F9F', text: '#18181B' },
  { name: 'Host Hot Pink', bg: '#F50082', text: '#FFFFFF' },
  { name: 'Female Magenta', bg: '#DC147A', text: '#FEF08A' },
  { name: 'Judges Violet', bg: '#4E00A8', text: '#FFFFFF' },
  { name: 'Slate Sad', bg: '#6E7278', text: '#09090B' },
  { name: 'Charcoal Gold', bg: '#27272E', text: '#FDBA74' },
];

export const FADE_DURATION_OPTIONS = [0, 0.3, 0.5, 1.0, 1.5, 2.0, 3.0, 4.5, 6.0];
