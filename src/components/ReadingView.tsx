import { useEffect, useState } from 'react';
import { CircleCheck, CircleX, Clock, Pause, Play, RotateCcw } from 'lucide-react';
import { readingPassages, readingQuestionTypes } from '../data';
import type { ReadingAttempt } from '../types';
import { convertReadingScore, formatTimer, getCefrBand, getCefrLabel } from '../utils/vstep';

interface ReadingViewProps {
  onRecordAttempt: (attempt: ReadingAttempt) => void;
}

export function ReadingView({ onRecordAttempt }: ReadingViewProps) {
  const [mode, setMode] = useState<'single' | 'full'>('single');
  const [passageIdx, setPassageIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(3600);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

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

  const activePassages = mode === 'full' ? readingPassages : [readingPassages[passageIdx]];
  const currentPassage = readingPassages[passageIdx];
  const allQuestions = activePassages.flatMap((p) => p.questions);
  const answeredCount = allQuestions.filter((q) => answers[q.id] !== undefined).length;

  const handleModeChange = (nextMode: 'single' | 'full') => {
    setMode(nextMode);
    setSubmitted(false);
    setAnswers({});
    setTimerRunning(false);
    setTimeLeft(3600);
  };

  const handlePassageChange = (idx: number) => {
    setPassageIdx(idx);
    if (mode === 'single') {
      setSubmitted(false);
    }
  };

  const handleSelectOption = (questionId: string, optIdx: number) => {
    if (submitted) return;
    if (!timerRunning && timeLeft === 3600) {
      setTimerRunning(true);
    }
    setAnswers((prev) => ({ ...prev, [questionId]: optIdx }));
  };

  const handleSubmit = () => {
    setTimerRunning(false);
    setSubmitted(true);
    let correctCount = 0;
    const byType: Record<string, { correct: number; total: number }> = {};

    for (const q of allQuestions) {
      const isCorrect = answers[q.id] === q.correctIndex;
      if (isCorrect) correctCount += 1;
      if (!byType[q.questionType]) {
        byType[q.questionType] = { correct: 0, total: 0 };
      }
      byType[q.questionType].total += 1;
      if (isCorrect) byType[q.questionType].correct += 1;
    }

    const totalQuestions = allQuestions.length;
    const score = convertReadingScore(correctCount, totalQuestions);
    onRecordAttempt({
      id: `${Date.now()}`,
      mode,
      label:
        mode === 'full'
          ? 'Đề Reading đầy đủ (40 câu)'
          : `Bài đọc ${currentPassage.passageNumber}: ${currentPassage.title}`,
      correctCount,
      totalQuestions,
      vstepScore: score,
      cefrLevel: getCefrBand(score),
      byQuestionType: byType,
      timestamp: new Date().toISOString(),
    });
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
    setTimerRunning(false);
    setTimeLeft(3600);
  };

  const correctTotal = allQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
  const vstepScore = convertReadingScore(correctTotal, allQuestions.length);
  const cefrBand = getCefrBand(vstepScore);

  const renderParagraphText = (text: string) =>
    text.split(/(\[■ [A-D]\])/g).map((part, idx) =>
      /^\[■ [A-D]\]$/.test(part) ? (
        <span
          key={idx}
          className="mx-1 inline-block rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono text-xs font-bold text-[#B45309]"
        >
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      )
    );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCCB] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
            Kỹ năng Reading · 4 bài đọc · 40 câu · 8 dạng chuẩn VSTEP
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#1C1917]">
            Luyện Đọc hiểu Học thuật &amp; Quy đổi điểm VSTEP
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Độ khó tăng dần từ B1 đến B2+, bao phủ đủ 8 dạng câu hỏi chính thức trong 60 phút với quy đổi{' '}
            <span className="font-mono font-semibold text-[#1C1917]">(số câu đúng / 40) × 10</span>.
          </p>
        </div>

        <div className="flex rounded-xl border border-[#E8DCCB] bg-white p-1">
          <button
            type="button"
            onClick={() => handleModeChange('single')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              mode === 'single' ? 'bg-[#EA580C] text-white' : 'text-[#57534E] hover:bg-[#FEF7EA]'
            }`}
          >
            Luyện từng bài (10 câu)
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('full')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              mode === 'full' ? 'bg-[#EA580C] text-white' : 'text-[#57534E] hover:bg-[#FEF7EA]'
            }`}
          >
            Thi thử đủ 4 bài (40 câu · 60p)
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8DCCB] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {readingPassages.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePassageChange(idx)}
              className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-colors ${
                passageIdx === idx
                  ? 'border-[#EA580C] bg-[#FEF7EA] text-[#1C1917]'
                  : 'border-[#E8DCCB] bg-[#FFFDF8] text-[#57534E] hover:border-[#F59E0B]'
              }`}
            >
              Bài {p.passageNumber} · {p.targetBand}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-[#E8DCCB] bg-[#FFFDF8] px-3 py-1.5">
            <Clock className="h-4 w-4 text-[#EA580C]" />
            <span
              className={`font-mono text-sm font-bold tabular-nums ${
                timeLeft === 0 ? 'text-[#DC2626]' : 'text-[#1C1917]'
              }`}
            >
              {formatTimer(timeLeft)}
            </span>
            <span className="rounded bg-[#FEF7EA] px-1.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
              60 phút
            </span>
            <button
              type="button"
              disabled={timeLeft === 0 || submitted}
              onClick={() => setTimerRunning((prev) => !prev)}
              className="ml-1 text-xs font-semibold text-[#EA580C] hover:underline disabled:opacity-50"
              aria-label={timerRunning ? 'Tạm dừng đồng hồ' : 'Bắt đầu đồng hồ'}
            >
              {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimeLeft(3600);
              }}
              className="text-[#78716C] hover:text-[#1C1917]"
              aria-label="Đặt lại đồng hồ 60 phút"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <span className="font-mono text-xs font-semibold text-[#57534E] tabular-nums">
            Đã chọn: {answeredCount}/{allQuestions.length}
          </span>

          {submitted ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E8DCCB] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Làm lại</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="min-h-[40px] rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C2410C]"
            >
              Nộp bài &amp; Chấm điểm
            </button>
          )}
        </div>
      </div>

      {timeLeft === 0 && !submitted && (
        <div className="mt-4 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs font-semibold text-[#B91C1C]">
          Đã hết 60 phút làm bài phần thi Reading. Hãy nhấn “Nộp bài &amp; Chấm điểm” để xem kết quả!
        </div>
      )}

      {submitted && (
        <div className="mt-6 rounded-2xl border border-[#F59E0B]/50 bg-[#FEF7EA] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCCB] pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">Kết quả Reading VSTEP</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#1C1917]">
                Đúng {correctTotal} / {allQuestions.length} câu · {getCefrLabel(cefrBand)}
              </h2>
              <p className="mt-0.5 text-xs text-[#57534E]">
                Quy đổi chuẩn VSTEP (làm tròn 0.5): ({correctTotal} / {allQuestions.length}) × 10 ={' '}
                {vstepScore.toFixed(1)} điểm
              </p>
            </div>
            <div className="text-right">
              <span className="font-display text-4xl font-bold text-[#EA580C] tabular-nums">
                {vstepScore.toFixed(1)}
              </span>
              <span className="ml-1 text-sm font-semibold text-[#78716C]">/ 10</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {readingQuestionTypes.map((qt) => {
              const items = allQuestions.filter((q) => q.questionType === qt);
              const correctCount = items.filter((q) => answers[q.id] === q.correctIndex).length;
              return (
                <div key={qt} className="rounded-xl border border-[#E8DCCB] bg-white px-3.5 py-2.5 text-xs">
                  <p className="font-semibold text-[#1C1917] line-clamp-1">{qt}</p>
                  <p className="mt-1 font-mono font-bold text-[#EA580C] tabular-nums">
                    {items.length > 0 ? `${correctCount}/${items.length} câu đúng` : '—'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Passage & Questions Split */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <article className="lg:col-span-6">
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
              {currentPassage.difficultyLabel} · {currentPassage.topicTag}
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#1C1917]">{currentPassage.title}</h2>
            <div className="mt-5 space-y-4 text-[15px] leading-[1.75] text-[#1C1917]">
              {currentPassage.paragraphs.map((para) => (
                <p key={para.label}>
                  <span className="mr-2 font-mono text-xs font-bold text-[#EA580C]">[{para.label}]</span>
                  {renderParagraphText(para.text)}
                </p>
              ))}
            </div>
          </div>
        </article>

        <div className="space-y-4 lg:col-span-6">
          {mode === 'full' && (
            <div className="rounded-xl border border-[#E8DCCB] bg-[#FEF7EA]/70 px-4 py-3 text-xs font-medium text-[#57534E]">
              Đang xem câu hỏi của <strong>Bài đọc {currentPassage.passageNumber}</strong> (Câu{' '}
              {currentPassage.questions[0].number}–
              {currentPassage.questions[currentPassage.questions.length - 1].number}). Chọn tab Bài 1–4 ở trên để
              chuyển qua lại giữa 4 bài đọc trước khi nhấn Nộp bài.
            </div>
          )}

          {currentPassage.questions.map((q) => {
            const selectedOpt = answers[q.id];
            const isCorrect = selectedOpt === q.correctIndex;
            return (
              <div key={q.id} className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#EA580C]">Câu {q.number}</span>
                  <span className="text-xs font-semibold text-[#78716C]">{q.questionType}</span>
                </div>
                <p className="mt-2 text-sm font-semibold leading-relaxed text-[#1C1917]">{q.questionText}</p>
                {q.highlightedExcerpt && (
                  <blockquote className="mt-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#FEF7EA]/70 p-3 text-xs italic text-[#1C1917]">
                    “{q.highlightedExcerpt}”
                  </blockquote>
                )}

                <div className="mt-3 space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const letter = ['A', 'B', 'C', 'D'][optIdx];
                    const isSelected = selectedOpt === optIdx;
                    const isAnswer = optIdx === q.correctIndex;
                    let styleClass =
                      'border-[#E8DCCB] bg-[#FFFDF8] text-[#1C1917] hover:border-[#EA580C]';

                    if (submitted) {
                      if (isAnswer) {
                        styleClass = 'border-[#16A34A] bg-[#F0FDF4] font-semibold text-[#15803D]';
                      } else if (isSelected && !isAnswer) {
                        styleClass = 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]';
                      } else {
                        styleClass = 'border-[#F4ECE1] bg-white text-[#78716C]';
                      }
                    } else if (isSelected) {
                      styleClass = 'border-[#EA580C] bg-[#FEF7EA] font-semibold text-[#1C1917]';
                    }

                    return (
                      <button
                        key={letter}
                        type="button"
                        disabled={submitted}
                        onClick={() => handleSelectOption(q.id, optIdx)}
                        className={`flex min-h-[42px] w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${styleClass}`}
                      >
                        <span className="font-mono text-xs font-bold">{letter}.</span>
                        <span className="flex-1">{opt}</span>
                        {submitted && isAnswer && <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />}
                        {submitted && isSelected && !isAnswer && (
                          <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div
                    className={`mt-4 rounded-xl border p-3.5 text-xs leading-relaxed ${
                      isCorrect
                        ? 'border-[#16A34A]/30 bg-[#F0FDF4]/50 text-[#1C1917]'
                        : 'border-[#D97706]/30 bg-[#FFFBEB] text-[#1C1917]'
                    }`}
                  >
                    <p className="font-bold text-[#B45309]">
                      Dẫn chứng: <span className="font-normal italic">“{q.evidenceQuote}”</span>
                    </p>
                    <p className="mt-1.5 text-[#57534E]">{q.explanationVi}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
