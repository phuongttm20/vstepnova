import { useEffect, useState } from 'react';
import {
  CircleAlert,
  CircleCheck,
  Clock,
  Eye,
  EyeOff,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { writingGenres, writingTask1Topics, writingTask2Topics } from '../data';
import type { TargetLevel, WritingAttempt, WritingEvaluationResult } from '../types';
import { formatTimer } from '../utils/vstep';

interface WritingViewProps {
  studiedWritingTopicIds: string[];
  onMarkStudied: (topicId: string) => void;
  onRecordAttempt: (attempt: WritingAttempt) => void;
}

export function WritingView({
  studiedWritingTopicIds,
  onMarkStudied,
  onRecordAttempt,
}: WritingViewProps) {
  const [taskType, setTaskType] = useState<'task1' | 'task2'>('task2');
  const [selectedTask1Id, setSelectedTask1Id] = useState<string>(writingTask1Topics[0].id);
  const [selectedTask2Id, setSelectedTask2Id] = useState<number>(1);
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sampleLevel, setSampleLevel] = useState<TargetLevel>('B2');
  const [targetLevel, setTargetLevel] = useState<TargetLevel>('B2');
  const [showSuggestedAnswer, setShowSuggestedAnswer] = useState<boolean>(false);

  const [essayText, setEssayText] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(2400);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<WritingEvaluationResult | null>(null);

  const currentTask1 =
    writingTask1Topics.find((t) => t.id === selectedTask1Id) || writingTask1Topics[0];
  const currentTask2 =
    writingTask2Topics.find((t) => t.id === selectedTask2Id) || writingTask2Topics[0];

  const filteredTask2 = writingTask2Topics.filter((topic) => {
    const matchesGenre = selectedGenre === 'All' || topic.genre === selectedGenre;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      topic.title.toLowerCase().includes(q) ||
      topic.titleVi.toLowerCase().includes(q) ||
      topic.prompt.toLowerCase().includes(q);
    return matchesGenre && matchesSearch;
  });

  useEffect(() => {
    if (taskType === 'task2') {
      onMarkStudied(`task2-${currentTask2.id}`);
    }
  }, [taskType, currentTask2.id, onMarkStudied]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleSwitchTask = (nextTask: 'task1' | 'task2') => {
    setTaskType(nextTask);
    setTimerRunning(false);
    setTimeLeft(nextTask === 'task1' ? 1200 : 2400);
    setEvaluation(null);
    setEvalError(null);
    setShowSuggestedAnswer(false);
  };

  const wordCount = essayText.trim() ? essayText.trim().split(/\s+/).length : 0;
  const minWords = taskType === 'task1' ? 120 : 250;
  const activeTitle =
    taskType === 'task1'
      ? `${currentTask1.code}: ${currentTask1.title}`
      : `Đề ${currentTask2.id}: ${currentTask2.title}`;
  const activePrompt = taskType === 'task1' ? currentTask1.prompt : currentTask2.prompt;
  const activeSamples = taskType === 'task1' ? currentTask1.samples : currentTask2.samples;
  const displayedSample = sampleLevel === 'B1' ? activeSamples.b1 : activeSamples.b2;
  const sampleWordCount = displayedSample.trim().split(/\s+/).length;
  const activeVocabulary = taskType === 'task1' ? currentTask1.vocabulary : currentTask2.vocabulary;

  const handleEvaluate = async () => {
    setEvalError(null);
    if (wordCount < 20) {
      setEvalError('Vui lòng viết tối thiểu 20 từ tiếng Anh trước khi gửi AI chấm điểm.');
      return;
    }
    setIsEvaluating(true);
    try {
      const response = await fetch('/api/writing/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType,
          topicTitle: activeTitle,
          prompt: activePrompt,
          responseText: essayText,
          targetLevel,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Lỗi chấm bài Writing.');
      }
      const result = data as WritingEvaluationResult;
      setEvaluation(result);
      onRecordAttempt({
        id: `${Date.now()}`,
        taskType,
        topicId: taskType === 'task1' ? currentTask1.id : `task2-${currentTask2.id}`,
        topicTitle: activeTitle,
        wordCount: result.wordCount,
        score: result.overallScore,
        cefrLevel: result.cefrLevel,
        criteria: {
          taskFulfillment: result.criteria.taskFulfillment.score,
          organization: result.criteria.organization.score,
          vocabulary: result.criteria.vocabulary.score,
          grammar: result.criteria.grammar.score,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Không thể kết nối máy chủ chấm bài.');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCCB] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
            Kỹ năng Writing · Trọn bộ 30 đề luận &amp; Thư/Email
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#1C1917]">
            Luyện Viết VSTEP &amp; Chấm điểm Tự động
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Tích hợp đủ 30 đề Task 2 (40 phút) kèm bài mẫu B1–B2, Task 1 viết thư (20 phút) trang trọng/thân mật
            cùng module chấm 4 tiêu chí chuẩn VSTEP.
          </p>
        </div>

        <div className="flex rounded-xl border border-[#E8DCCB] bg-white p-1">
          <button
            type="button"
            onClick={() => handleSwitchTask('task1')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              taskType === 'task1' ? 'bg-[#EA580C] text-white' : 'text-[#57534E] hover:bg-[#FEF7EA]'
            }`}
          >
            Task 1 · Viết Thư/Email ({writingTask1Topics.length})
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTask('task2')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              taskType === 'task2' ? 'bg-[#EA580C] text-white' : 'text-[#57534E] hover:bg-[#FEF7EA]'
            }`}
          >
            Task 2 · 30 Đề Luận (B1–B2)
          </button>
        </div>
      </div>

      {/* Topic Selector */}
      <div className="mt-6 rounded-2xl border border-[#E8DCCB] bg-white p-4">
        {taskType === 'task1' ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {writingTask1Topics.map((topic) => {
              const selected = topic.id === currentTask1.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    setSelectedTask1Id(topic.id);
                    setEvaluation(null);
                    setShowSuggestedAnswer(false);
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? 'border-[#EA580C] bg-[#FEF7EA]'
                      : 'border-[#F4ECE1] bg-[#FFFDF8] hover:border-[#F59E0B]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#B45309]">
                    {topic.code} · {topic.style}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1C1917] line-clamp-1">{topic.title}</p>
                  <p className="mt-0.5 text-xs text-[#78716C] line-clamp-1">{topic.titleVi}</p>
                </button>
              );
            })}
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {writingGenres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setSelectedGenre(genre)}
                    className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                      selectedGenre === genre
                        ? 'bg-[#1C1917] text-white'
                        : 'border border-[#E8DCCB] bg-[#FFFDF8] text-[#57534E] hover:border-[#EA580C]'
                    }`}
                  >
                    {genre === 'All' ? 'Tất cả (30 đề)' : genre}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm đề số hoặc chủ đề..."
                  className="h-9 w-full rounded-xl border border-[#E8DCCB] bg-[#FFFDF8] pl-9 pr-3 text-xs text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTask2.map((topic) => {
                const selected = topic.id === currentTask2.id;
                const studied = studiedWritingTopicIds.includes(`task2-${topic.id}`);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      setSelectedTask2Id(topic.id);
                      setEvaluation(null);
                      setShowSuggestedAnswer(false);
                    }}
                    className={`flex items-start justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? 'border-[#EA580C] bg-[#FEF7EA]'
                        : 'border-[#F4ECE1] bg-[#FFFDF8] hover:border-[#F59E0B]'
                    }`}
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-[#B45309]">
                        Đề {topic.id} · {topic.genre}
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#1C1917]">{topic.title}</p>
                    </div>
                    {studied && <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
              {taskType === 'task1'
                ? `${currentTask1.code} · Văn phong ${currentTask1.style}`
                : `Task 2 · Đề số ${currentTask2.id} · ${currentTask2.genre}`}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#1C1917]">
              {taskType === 'task1' ? currentTask1.titleVi : currentTask2.titleVi}
            </h2>

            <div className="mt-4 rounded-xl border border-[#F59E0B]/40 bg-[#FEF7EA]/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                Đề bài tiếng Anh (Exam Prompt)
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1C1917]">{activePrompt}</p>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Yêu cầu trọng tâm</p>
                <p className="mt-1 text-sm text-[#57534E]">
                  {taskType === 'task1' ? currentTask1.requirementVi : currentTask2.requirementVi}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Dàn ý gợi ý (Outline)</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-[#57534E]">
                  {(taskType === 'task1' ? currentTask1.outlineVi : currentTask2.outlineVi).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              {taskType === 'task2' && currentTask2.replacementPhrases.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                    Cụm từ thay thế tránh lặp từ (Paraphrasing)
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs font-medium text-[#B45309]">
                    {currentTask2.replacementPhrases.map((phrase) => (
                      <li key={phrase}>· {phrase}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Collapsible Suggested Answer Module (Hidden by default until clicking "Xem đáp án") */}
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#1C1917]">
                  Đáp án gợi ý &amp; Bài viết mẫu (B1 · B2)
                </h3>
                <p className="text-xs text-[#78716C]">
                  {showSuggestedAnswer ? (
                    <>
                      Độ dài mẫu {sampleLevel}:{' '}
                      <span className="font-mono font-semibold tabular-nums">{sampleWordCount}</span> từ
                    </>
                  ) : (
                    'Phần trả lời gợi ý đang được ẩn để bạn tự viết bài trước. Nhấn “Xem đáp án” để mở.'
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowSuggestedAnswer((prev) => !prev)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  showSuggestedAnswer
                    ? 'border border-[#E8DCCB] bg-[#FFFDF8] text-[#57534E] hover:border-[#EA580C] hover:text-[#1C1917]'
                    : 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
                }`}
              >
                {showSuggestedAnswer ? (
                  <>
                    <EyeOff className="h-4 w-4" />
                    <span>Ẩn đáp án</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" />
                    <span>Xem đáp án</span>
                  </>
                )}
              </button>
            </div>

            {showSuggestedAnswer && (
              <div className="mt-4 border-t border-[#F4ECE1] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Bài viết mẫu tham khảo ({sampleLevel})
                  </span>
                  <div className="flex gap-1.5">
                    {(['B1', 'B2'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSampleLevel(lvl)}
                        className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          sampleLevel === lvl
                            ? 'bg-[#EA580C] text-white'
                            : 'border border-[#E8DCCB] bg-[#FFFDF8] text-[#57534E]'
                        }`}
                      >
                        Bài mẫu {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 max-h-[420px] overflow-y-auto rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#1C1917]">{displayedSample}</p>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                    Từ vựng đắt giá theo cấp độ
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeVocabulary.map((v) => (
                      <div
                        key={v.word}
                        className="flex items-baseline justify-between gap-2 rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#1C1917]">{v.word}</span>
                          <p className="text-[#57534E]">{v.meaningVi}</p>
                        </div>
                        <span className="font-mono font-bold text-[#EA580C]">{v.level}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Essay Editor & AI Grading */}
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4ECE1] pb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <Clock className="h-4 w-4 text-[#EA580C]" />
                <span
                  className={`font-mono text-lg font-bold tabular-nums ${
                    timeLeft === 0 ? 'text-[#DC2626]' : 'text-[#1C1917]'
                  }`}
                >
                  {formatTimer(timeLeft)}
                </span>
                <span className="rounded-md bg-[#FEF7EA] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                  Quy định: {taskType === 'task1' ? '20 phút' : '40 phút'}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((prev) => !prev)}
                  disabled={timeLeft === 0}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E8DCCB] px-2.5 py-1 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C] disabled:opacity-50"
                >
                  {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{timerRunning ? 'Tạm dừng' : 'Bấm giờ'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimeLeft(taskType === 'task1' ? 1200 : 2400);
                  }}
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#E8DCCB] px-2 text-[#78716C] hover:text-[#1C1917]"
                  aria-label="Đặt lại đồng hồ"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="text-right">
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    wordCount >= minWords ? 'text-[#16A34A]' : 'text-[#D97706]'
                  }`}
                >
                  {wordCount} / {minWords}+ từ
                </span>
              </div>
            </div>

            {timeLeft === 0 && (
              <div className="mt-3 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-3.5 py-2 text-xs font-semibold text-[#B91C1C]">
                Đã hết thời gian làm bài ({taskType === 'task1' ? '20 phút' : '40 phút'}). Hãy nhấn “Chấm điểm AI VSTEP”
                để hoàn tất bài thi!
              </div>
            )}

            <textarea
              rows={15}
              value={essayText}
              onChange={(e) => {
                const next = e.target.value;
                setEssayText(next);
                const fullTime = taskType === 'task1' ? 1200 : 2400;
                if (!timerRunning && timeLeft === fullTime && next.trim().length > 0) {
                  setTimerRunning(true);
                }
              }}
              placeholder={
                taskType === 'task1'
                  ? 'Viết bức thư hoặc email tiếng Anh của bạn tại đây (tối thiểu 120 từ · 20 phút)...'
                  : 'Viết bài luận tiếng Anh theo bố cục Mở bài - 2 Thân bài - Kết bài tại đây (tối thiểu 250 từ · 40 phút)...'
              }
              className="mt-4 w-full rounded-xl border border-[#E8DCCB] bg-[#FFFDF8] p-4 text-sm leading-relaxed text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-medium text-[#57534E]">Chấm theo mục tiêu:</span>
                {(['B1', 'B2'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setTargetLevel(lvl)}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 font-semibold ${
                      targetLevel === lvl ? 'bg-[#1C1917] text-white' : 'border border-[#E8DCCB] text-[#57534E]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {essayText && (
                  <button
                    type="button"
                    onClick={() => {
                      setEssayText('');
                      setEvaluation(null);
                    }}
                    className="min-h-[42px] rounded-xl border border-[#E8DCCB] px-3.5 py-2 text-xs font-semibold text-[#78716C] hover:text-[#1C1917]"
                  >
                    Xóa bài
                  </button>
                )}
                <button
                  type="button"
                  disabled={isEvaluating}
                  onClick={handleEvaluate}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C] disabled:opacity-60"
                >
                  {isEvaluating ? (
                    <>
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      <span>Đang chấm theo chuẩn VSTEP...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Chấm điểm AI VSTEP</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {evalError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-3.5 text-sm text-[#B91C1C]">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{evalError}</span>
              </div>
            )}
          </div>

          {evaluation && (
            <div className="space-y-5 rounded-2xl border border-[#E8DCCB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FEF7EA] p-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Kết quả chấm điểm Writing VSTEP
                  </p>
                  <p className="mt-1 text-sm text-[#57534E]">
                    Số từ: <strong className="tabular-nums">{evaluation.wordCount}</strong> · Trình độ đạt:{' '}
                    <strong className="text-[#1C1917]">{evaluation.cefrLevel}</strong>
                  </p>
                  <p className="mt-0.5 text-xs text-[#78716C]">{evaluation.wordCountCheck}</p>
                </div>
                <div className="text-right">
                  <span className="font-display text-4xl font-bold text-[#EA580C] tabular-nums">
                    {evaluation.overallScore.toFixed(1)}
                  </span>
                  <span className="ml-1 text-sm font-semibold text-[#78716C]">/ 10</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  { label: 'Task Fulfillment (Hoàn thành yêu cầu)', item: evaluation.criteria.taskFulfillment },
                  { label: 'Organization (Bố cục & Liên kết)', item: evaluation.criteria.organization },
                  { label: 'Vocabulary (Từ vựng & Collocations)', item: evaluation.criteria.vocabulary },
                  { label: 'Grammar (Đa dạng & Chính xác)', item: evaluation.criteria.grammar },
                ].map((crit) => (
                  <div key={crit.label} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1C1917]">{crit.label}</span>
                      <span className="font-mono text-sm font-bold text-[#EA580C] tabular-nums">
                        {crit.item.score.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">{crit.item.comment}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                  Nhận xét tổng quát của giám khảo
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1C1917]">{evaluation.overallFeedback}</p>
              </div>

              {evaluation.grammarCorrections.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Sửa lỗi ngữ pháp &amp; diễn đạt trong bài
                  </p>
                  <div className="mt-2 space-y-2.5">
                    {evaluation.grammarCorrections.map((corr, idx) => (
                      <div
                        key={`${corr.original}-${idx}`}
                        className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3 text-xs"
                      >
                        <p className="text-[#DC2626] line-through">{corr.original}</p>
                        <p className="mt-1 font-semibold text-[#15803D]">→ {corr.corrected}</p>
                        <p className="mt-1 text-[#57534E]">{corr.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {evaluation.vocabularyUpgrades.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Gợi ý nâng cấp từ vựng lên B2
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {evaluation.vocabularyUpgrades.map((up, idx) => (
                      <div
                        key={`${up.basic}-${idx}`}
                        className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3 text-xs"
                      >
                        <span className="text-[#78716C]">{up.basic}</span>{' '}
                        <span className="font-bold text-[#EA580C]">→ {up.upgradedB2}</span>
                        <p className="mt-1 text-[#57534E]">{up.meaning}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
