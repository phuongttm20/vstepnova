import { useState, type ReactNode } from 'react';
import { Award, BookOpen, CircleCheck, Headphones, Layers, Mic, PenTool, RotateCcw } from 'lucide-react';
import {
  grammarTopics,
  readingQuestionTypes,
  speakingTopics,
  vocabTopics,
  writingTask2Topics,
} from '../data';
import type { NavTab, ProgressMetrics, UserProgress } from '../types';
import { getCefrLabel } from '../utils/vstep';

interface ProgressViewProps {
  progress: UserProgress;
  metrics: ProgressMetrics;
  onResetProgress: () => void;
  onNavigate: (tab: NavTab) => void;
}

export function ProgressView({
  progress,
  metrics,
  onResetProgress,
  onNavigate,
}: ProgressViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const writingRubric =
    progress.writingAttempts.length > 0
      ? {
          taskFulfillment:
            progress.writingAttempts.reduce((sum, a) => sum + a.criteria.taskFulfillment, 0) /
            progress.writingAttempts.length,
          organization:
            progress.writingAttempts.reduce((sum, a) => sum + a.criteria.organization, 0) /
            progress.writingAttempts.length,
          vocabulary:
            progress.writingAttempts.reduce((sum, a) => sum + a.criteria.vocabulary, 0) /
            progress.writingAttempts.length,
          grammar:
            progress.writingAttempts.reduce((sum, a) => sum + a.criteria.grammar, 0) /
            progress.writingAttempts.length,
        }
      : null;

  const speakingRubric =
    progress.speakingAttempts.length > 0
      ? {
          fluency:
            progress.speakingAttempts.reduce((sum, a) => sum + a.criteria.fluency, 0) /
            progress.speakingAttempts.length,
          lexical:
            progress.speakingAttempts.reduce((sum, a) => sum + a.criteria.lexical, 0) /
            progress.speakingAttempts.length,
          grammar:
            progress.speakingAttempts.reduce((sum, a) => sum + a.criteria.grammar, 0) /
            progress.speakingAttempts.length,
          pronunciation:
            progress.speakingAttempts.reduce((sum, a) => sum + a.criteria.pronunciation, 0) /
            progress.speakingAttempts.length,
        }
      : null;

  const skillCards: Array<{
    id: NavTab;
    name: string;
    icon: ReactNode;
    score: number | null;
    attempts: string;
  }> = [
    {
      id: 'speaking',
      name: 'Speaking',
      icon: <Mic className="h-5 w-5 text-[#EA580C]" />,
      score: metrics.speakingAvg,
      attempts: `${progress.speakingAttempts.length} lượt chấm AI`,
    },
    {
      id: 'writing',
      name: 'Writing',
      icon: <PenTool className="h-5 w-5 text-[#EA580C]" />,
      score: metrics.writingAvg,
      attempts: `${progress.writingAttempts.length} bài luận/thư`,
    },
    {
      id: 'reading',
      name: 'Reading',
      icon: <BookOpen className="h-5 w-5 text-[#EA580C]" />,
      score: metrics.readingBestOrLatest,
      attempts: `${progress.readingAttempts.length} bài thi thử`,
    },
    {
      id: 'listening',
      name: 'Listening',
      icon: <Headphones className="h-5 w-5 text-[#EA580C]" />,
      score: metrics.listeningBestOrLatest,
      attempts: `${progress.listeningAttempts.length} bài nghe`,
    },
  ];

  const recentAttempts = [
    ...progress.speakingAttempts.map((a) => ({
      key: `sp-${a.id}`,
      skill: 'Speaking',
      title: `${a.topicTitle} · ${a.partLabel}`,
      detail: a.cefrLevel,
      score: `${a.score.toFixed(1)} / 10`,
      timestamp: a.timestamp,
    })),
    ...progress.writingAttempts.map((a) => ({
      key: `wr-${a.id}`,
      skill: 'Writing',
      title: `${a.taskType.toUpperCase()} · ${a.topicTitle}`,
      detail: `${a.wordCount} từ · ${a.cefrLevel}`,
      score: `${a.score.toFixed(1)} / 10`,
      timestamp: a.timestamp,
    })),
    ...progress.readingAttempts.map((a) => ({
      key: `rd-${a.id}`,
      skill: 'Reading',
      title: a.label,
      detail: `${a.correctCount}/${a.totalQuestions} câu đúng · ${a.cefrLevel}`,
      score: `${a.vstepScore.toFixed(1)} / 10`,
      timestamp: a.timestamp,
    })),
    ...progress.listeningAttempts.map((a) => ({
      key: `ls-${a.id}`,
      skill: 'Listening',
      title: a.label,
      detail: `${a.correctCount}/${a.totalQuestions} câu đúng · ${a.cefrLevel}`,
      score: `${a.vstepScore.toFixed(1)} / 10`,
      timestamp: a.timestamp,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 12);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-6 rounded-3xl border border-[#E8DCCB] bg-white p-6 shadow-sm sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
            Hồ sơ theo dõi tiến độ học tập
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#1C1917]">
            Tổng quan năng lực VSTEP cá nhân
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#57534E]">
            Toàn bộ điểm AI Speaking, Writing, bài thi Reading 8 dạng, Listening 35 câu và bài tập Grammar and
            Vocabulary được lưu tự động trên trình duyệt của bạn.
          </p>
        </div>

        <div className="flex items-center gap-5 rounded-2xl border border-[#F59E0B]/40 bg-[#FEF7EA] px-6 py-4">
          <Award className="h-10 w-10 text-[#EA580C]" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              Điểm VSTEP Trung bình
            </p>
            <div className="mt-0.5 flex items-baseline gap-2.5">
              <span className="font-display text-4xl font-bold text-[#EA580C] tabular-nums">
                {metrics.estimatedOverallBand === null ? '—' : metrics.estimatedOverallBand.toFixed(1)}
              </span>
              <span className="text-sm font-semibold text-[#1C1917]">
                {metrics.estimatedCefr ? getCefrLabel(metrics.estimatedCefr) : 'Chưa đủ dữ liệu'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {skillCards.map((card) => {
          const pct = card.score === null ? 0 : Math.round((card.score / 10) * 100);
          return (
            <div
              key={card.id}
              onClick={() => onNavigate(card.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate(card.id);
                }
              }}
              className="cursor-pointer rounded-2xl border border-[#E8DCCB] bg-white p-5 transition-colors hover:border-[#EA580C]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {card.icon}
                  <h2 className="font-display text-lg font-bold text-[#1C1917]">{card.name}</h2>
                </div>
                <span className="font-mono text-xl font-bold text-[#EA580C] tabular-nums">
                  {card.score === null ? '—' : card.score.toFixed(1)}
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F4ECE1]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EA580C] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-2.5 text-xs font-medium text-[#78716C]">{card.attempts}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6 lg:col-span-6">
          <h2 className="font-display text-xl font-bold text-[#1C1917]">
            Độ thành thạo 8 dạng câu hỏi Reading
          </h2>
          <p className="mt-1 text-xs text-[#78716C]">
            Tổng hợp tỷ lệ làm đúng từng dạng câu hỏi qua các lần luyện tập Reading.
          </p>
          <div className="mt-5 space-y-3.5">
            {readingQuestionTypes.map((qt) => {
              const stat = metrics.readingTypeMastery[qt];
              return (
                <div key={qt}>
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[#1C1917]">{qt}</span>
                    <span className="font-mono text-[#57534E] tabular-nums">
                      {stat.total > 0 ? `${stat.correct}/${stat.total} (${stat.pct}%)` : 'Chưa làm'}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F4ECE1]">
                    <div
                      className="h-full rounded-full bg-[#D97706] transition-all duration-300"
                      style={{ width: `${stat.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6">
            <h2 className="font-display text-xl font-bold text-[#1C1917]">
              Điểm thành phần Speaking &amp; Writing
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  Speaking Rubric (TB)
                </p>
                {speakingRubric ? (
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#57534E]">Fluency &amp; Coherence</dt>
                      <dd className="font-mono font-semibold tabular-nums">{speakingRubric.fluency.toFixed(1)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#57534E]">Lexical Resource</dt>
                      <dd className="font-mono font-semibold tabular-nums">{speakingRubric.lexical.toFixed(1)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#57534E]">Grammatical Range</dt>
                      <dd className="font-mono font-semibold tabular-nums">{speakingRubric.grammar.toFixed(1)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#57534E]">Pronunciation</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {speakingRubric.pronunciation.toFixed(1)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-3 text-xs text-[#78716C]">Chưa có bài nói được AI chấm điểm.</p>
                )}
              </div>

              <div className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  Writing Rubric (TB)
                </p>
                {writingRubric ? (
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#57534E]">Task Fulfillment</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {writingRubric.taskFulfillment.toFixed(1)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#57534E]">Organization</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {writingRubric.organization.toFixed(1)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#57534E]">Vocabulary</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {writingRubric.vocabulary.toFixed(1)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#57534E]">Grammar</dt>
                      <dd className="font-mono font-semibold tabular-nums">{writingRubric.grammar.toFixed(1)}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-3 text-xs text-[#78716C]">Chưa có bài viết được AI chấm điểm.</p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#EA580C]" />
              <h2 className="font-display text-xl font-bold text-[#1C1917]">Tiến độ Hoàn thành Tài liệu</h2>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3.5">
                <p className="text-xs text-[#78716C]">Chủ đề Speaking đã xem</p>
                <p className="mt-1 font-display text-xl font-bold text-[#1C1917] tabular-nums">
                  {progress.studiedSpeakingTopicIds.length} / {speakingTopics.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3.5">
                <p className="text-xs text-[#78716C]">Đề luận Writing đã xem</p>
                <p className="mt-1 font-display text-xl font-bold text-[#1C1917] tabular-nums">
                  {progress.studiedWritingTopicIds.length} / {writingTask2Topics.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3.5">
                <p className="text-xs text-[#78716C]">Ngữ pháp đã luyện tập</p>
                <p className="mt-1 font-display text-xl font-bold text-[#1C1917] tabular-nums">
                  {metrics.grammarCompletedCount} / {grammarTopics.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3.5">
                <p className="text-xs text-[#78716C]">Từ vựng chủ đề đã làm</p>
                <p className="mt-1 font-display text-xl font-bold text-[#1C1917] tabular-nums">
                  {metrics.vocabCompletedCount} / {vocabTopics.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-[#E8DCCB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C1917]">Lịch sử làm bài gần đây</h2>
            <p className="mt-0.5 text-xs text-[#78716C]">
              Hiển thị tối đa 12 lần chấm điểm mới nhất trên cả 4 kỹ năng.
            </p>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#DC2626]">Xóa toàn bộ lịch sử?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[36px] rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Xác nhận xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[36px] rounded-lg border border-[#E8DCCB] px-3 py-1.5 text-xs font-semibold text-[#57534E]"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E8DCCB] px-3.5 py-2 text-xs font-semibold text-[#57534E] hover:border-[#DC2626] hover:text-[#DC2626]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Đặt lại dữ liệu tiến độ</span>
            </button>
          )}
        </div>

        <div className="mt-5 divide-y divide-[#F4ECE1]">
          {recentAttempts.map((item) => (
            <div key={item.key} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div className="flex items-center gap-3">
                <CircleCheck className="h-4 w-4 shrink-0 text-[#16A34A]" />
                <div>
                  <p className="font-semibold text-[#1C1917]">
                    <span className="text-[#EA580C]">{item.skill}</span> · {item.title}
                  </p>
                  <p className="text-xs text-[#78716C]">
                    {item.detail} · {new Date(item.timestamp).toLocaleString('vi-VN')}
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-[#1C1917] tabular-nums">{item.score}</span>
            </div>
          ))}
          {recentAttempts.length === 0 && (
            <p className="py-8 text-center text-sm text-[#78716C]">
              Chưa có bài luyện tập nào được chấm. Hãy chọn một kỹ năng ở thanh điều hướng để bắt đầu.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
