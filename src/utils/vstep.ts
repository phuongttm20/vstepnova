import type { ProgressMetrics, UserProgress } from '../types';
import { readingQuestionTypes } from '../data';

const STORAGE_KEY = 'vstep_sunlit_progress_v1';

export const EMPTY_PROGRESS: UserProgress = {
  speakingAttempts: [],
  writingAttempts: [],
  readingAttempts: [],
  listeningAttempts: [],
  completedGrammarIds: {},
  completedVocabIds: {},
  studiedSpeakingTopicIds: [],
  studiedWritingTopicIds: [],
};

export function roundVstepScore(score: number): number {
  return Math.round(Math.max(0, Math.min(10, score)) * 2) / 2;
}

export function getCefrBand(score: number): 'C1' | 'B2' | 'B1' | 'Dưới B1' {
  if (score >= 8.5) return 'C1';
  if (score >= 6.0) return 'B2';
  if (score >= 4.0) return 'B1';
  return 'Dưới B1';
}

export function getCefrLabel(cefr: string): string {
  switch (cefr) {
    case 'C1':
      return 'Bậc 5 · C1';
    case 'B2':
      return 'Bậc 4 · B2';
    case 'B1':
      return 'Bậc 3 · B1';
    default:
      return 'Chưa đạt B1';
  }
}

export function convertReadingScore(correct: number, total = 40): number {
  return total <= 0 ? 0 : roundVstepScore((correct / total) * 10);
}

export function convertListeningScore(correct: number, total = 35): number {
  return total <= 0 ? 0 : roundVstepScore((correct / total) * 10);
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      speakingAttempts: Array.isArray(parsed.speakingAttempts) ? parsed.speakingAttempts : [],
      writingAttempts: Array.isArray(parsed.writingAttempts) ? parsed.writingAttempts : [],
      readingAttempts: Array.isArray(parsed.readingAttempts) ? parsed.readingAttempts : [],
      listeningAttempts: Array.isArray(parsed.listeningAttempts) ? parsed.listeningAttempts : [],
      completedGrammarIds: parsed.completedGrammarIds || {},
      completedVocabIds: parsed.completedVocabIds || {},
      studiedSpeakingTopicIds: Array.isArray(parsed.studiedSpeakingTopicIds) ? parsed.studiedSpeakingTopicIds : [],
      studiedWritingTopicIds: Array.isArray(parsed.studiedWritingTopicIds) ? parsed.studiedWritingTopicIds : [],
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function resetProgressStorage(): UserProgress {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return EMPTY_PROGRESS;
}

export function computeMetrics(progress: UserProgress): ProgressMetrics {
  const speakingAvg =
    progress.speakingAttempts.length > 0
      ? roundVstepScore(
          progress.speakingAttempts.reduce((sum, item) => sum + item.score, 0) / progress.speakingAttempts.length
        )
      : null;

  const writingAvg =
    progress.writingAttempts.length > 0
      ? roundVstepScore(
          progress.writingAttempts.reduce((sum, item) => sum + item.score, 0) / progress.writingAttempts.length
        )
      : null;

  const readingBestOrLatest =
    progress.readingAttempts.length > 0
      ? roundVstepScore(
          progress.readingAttempts.reduce((sum, item) => sum + item.vstepScore, 0) / progress.readingAttempts.length
        )
      : null;

  const listeningBestOrLatest =
    progress.listeningAttempts.length > 0
      ? roundVstepScore(
          progress.listeningAttempts.reduce((sum, item) => sum + item.vstepScore, 0) /
            progress.listeningAttempts.length
        )
      : null;

  const skillScores = [speakingAvg, writingAvg, readingBestOrLatest, listeningBestOrLatest].filter(
    (s): s is number => s !== null
  );

  const estimatedOverallBand =
    skillScores.length > 0
      ? roundVstepScore(skillScores.reduce((sum, s) => sum + s, 0) / skillScores.length)
      : null;

  const estimatedCefr = estimatedOverallBand === null ? null : getCefrBand(estimatedOverallBand);

  const readingTypeMastery: Record<string, { correct: number; total: number; pct: number }> = {};
  for (const qt of readingQuestionTypes) {
    readingTypeMastery[qt] = { correct: 0, total: 0, pct: 0 };
  }
  for (const attempt of progress.readingAttempts) {
    for (const qt of readingQuestionTypes) {
      const stat = attempt.byQuestionType?.[qt];
      if (stat) {
        readingTypeMastery[qt].correct += stat.correct;
        readingTypeMastery[qt].total += stat.total;
      }
    }
  }
  for (const qt of readingQuestionTypes) {
    const item = readingTypeMastery[qt];
    item.pct = item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0;
  }

  return {
    speakingAvg,
    writingAvg,
    readingBestOrLatest,
    listeningBestOrLatest,
    estimatedOverallBand,
    estimatedCefr,
    grammarCompletedCount: Object.keys(progress.completedGrammarIds).length,
    vocabCompletedCount: Object.keys(progress.completedVocabIds).length,
    readingTypeMastery,
  };
}

const ttsCache = new Map<string, string>();

export interface TtsRequestPayload {
  cacheKey?: string;
  mode: 'single' | 'dialogue';
  text?: string;
  voiceName?: string;
  style?: string;
  dialogueLines?: Array<{ speaker: string; style: string; text: string }>;
}

export async function fetchTtsAudio(payload: TtsRequestPayload): Promise<string> {
  if (payload.cacheKey && ttsCache.has(payload.cacheKey)) {
    return ttsCache.get(payload.cacheKey)!;
  }
  const response = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Không thể tải tệp âm thanh từ máy chủ.');
  }
  const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
  if (payload.cacheKey) {
    ttsCache.set(payload.cacheKey, dataUrl);
  }
  return dataUrl;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Không thể đọc dữ liệu ghi âm.'));
      }
    };
    reader.onerror = () => reject(new Error('Lỗi chuyển đổi dữ liệu ghi âm.'));
    reader.readAsDataURL(blob);
  });
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
