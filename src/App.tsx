/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { OverviewView } from './components/OverviewView';
import { SpeakingView } from './components/SpeakingView';
import { WritingView } from './components/WritingView';
import { ReadingView } from './components/ReadingView';
import { ListeningView } from './components/ListeningView';
import { GrammarVocabView } from './components/GrammarVocabView';
import { ProgressView } from './components/ProgressView';
import type {
  ListeningAttempt,
  NavTab,
  ReadingAttempt,
  SpeakingAttempt,
  UserProgress,
  WritingAttempt,
} from './types';
import {
  computeMetrics,
  loadProgress,
  resetProgressStorage,
  saveProgress,
} from './utils/vstep';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const metrics = useMemo(() => computeMetrics(progress), [progress]);

  const handleNavigate = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleMarkSpeakingStudied = useCallback((topicId: string) => {
    setProgress((prev) =>
      prev.studiedSpeakingTopicIds.includes(topicId)
        ? prev
        : { ...prev, studiedSpeakingTopicIds: [...prev.studiedSpeakingTopicIds, topicId] }
    );
  }, []);

  const handleRecordSpeaking = useCallback((attempt: SpeakingAttempt) => {
    setProgress((prev) => ({
      ...prev,
      speakingAttempts: [attempt, ...prev.speakingAttempts],
    }));
  }, []);

  const handleMarkWritingStudied = useCallback((topicId: string) => {
    setProgress((prev) =>
      prev.studiedWritingTopicIds.includes(topicId)
        ? prev
        : { ...prev, studiedWritingTopicIds: [...prev.studiedWritingTopicIds, topicId] }
    );
  }, []);

  const handleRecordWriting = useCallback((attempt: WritingAttempt) => {
    setProgress((prev) => ({
      ...prev,
      writingAttempts: [attempt, ...prev.writingAttempts],
    }));
  }, []);

  const handleRecordReading = useCallback((attempt: ReadingAttempt) => {
    setProgress((prev) => ({
      ...prev,
      readingAttempts: [attempt, ...prev.readingAttempts],
    }));
  }, []);

  const handleRecordListening = useCallback((attempt: ListeningAttempt) => {
    setProgress((prev) => ({
      ...prev,
      listeningAttempts: [attempt, ...prev.listeningAttempts],
    }));
  }, []);

  const handleRecordGrammar = useCallback((topicId: string, score: number, total: number) => {
    setProgress((prev) => ({
      ...prev,
      completedGrammarIds: {
        ...prev.completedGrammarIds,
        [topicId]: { score, total, lastPracticed: new Date().toISOString() },
      },
    }));
  }, []);

  const handleRecordVocab = useCallback((topicId: string, score: number, total: number) => {
    setProgress((prev) => ({
      ...prev,
      completedVocabIds: {
        ...prev.completedVocabIds,
        [topicId]: { score, total, lastPracticed: new Date().toISOString() },
      },
    }));
  }, []);

  const handleResetProgress = useCallback(() => {
    setProgress(resetProgressStorage());
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFDF8] text-[#1C1917]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleNavigate}
        estimatedBand={metrics.estimatedOverallBand}
      />

      <main className="flex-1">
        {activeTab === 'overview' && (
          <OverviewView onNavigate={handleNavigate} progress={progress} metrics={metrics} />
        )}
        {activeTab === 'speaking' && (
          <SpeakingView
            studiedTopicIds={progress.studiedSpeakingTopicIds}
            onMarkStudied={handleMarkSpeakingStudied}
            onRecordAttempt={handleRecordSpeaking}
          />
        )}
        {activeTab === 'writing' && (
          <WritingView
            studiedWritingTopicIds={progress.studiedWritingTopicIds}
            onMarkStudied={handleMarkWritingStudied}
            onRecordAttempt={handleRecordWriting}
          />
        )}
        {activeTab === 'reading' && <ReadingView onRecordAttempt={handleRecordReading} />}
        {activeTab === 'listening' && <ListeningView onRecordAttempt={handleRecordListening} />}
        {activeTab === 'grammar-vocab' && (
          <GrammarVocabView
            completedGrammarIds={progress.completedGrammarIds}
            completedVocabIds={progress.completedVocabIds}
            onRecordGrammar={handleRecordGrammar}
            onRecordVocab={handleRecordVocab}
          />
        )}
        {activeTab === 'progress' && (
          <ProgressView
            progress={progress}
            metrics={metrics}
            onResetProgress={handleResetProgress}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-[#E8DCCB] bg-[#FEF7EA]/50 py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#78716C] sm:px-6 lg:px-8">
          <p className="font-semibold text-[#57534E]">
            VSTEP NOVA · Hệ thống luyện thi B1 – B2 chuẩn Bộ GD&amp;ĐT
          </p>
          <p>Thang quy đổi: 4.0–5.5 (B1 · Bậc 3) · 6.0–8.0 (B2 · Bậc 4) · 8.5–10.0 (C1 · Bậc 5)</p>
        </div>
      </footer>
    </div>
  );
}
