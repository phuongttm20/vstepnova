import { useEffect, useRef, useState } from 'react';
import {
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  Eye,
  EyeOff,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { listeningItems } from '../data';
import type { ListeningAttempt, ListeningItem } from '../types';
import { convertListeningScore, fetchTtsAudio, formatTimer, getCefrBand, getCefrLabel } from '../utils/vstep';

interface ListeningViewProps {
  onRecordAttempt: (attempt: ListeningAttempt) => void;
}

export function ListeningView({ onRecordAttempt }: ListeningViewProps) {
  const [activePart, setActivePart] = useState<1 | 2 | 3 | 'all'>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [visibleTranscripts, setVisibleTranscripts] = useState<Record<string, boolean>>({});
  const [timeLeft, setTimeLeft] = useState<number>(2400);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [audioErrors, setAudioErrors] = useState<Record<string, string>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);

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

  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  const visibleItems = listeningItems.filter((item) => activePart === 'all' || item.part === activePart);
  const allQuestions = visibleItems.flatMap((item) => item.questions);
  const answeredCount = allQuestions.filter((q) => answers[q.id] !== undefined).length;

  const handleChangePart = (nextPart: 1 | 2 | 3 | 'all') => {
    if (audioRef.current) {
      audioRef.current.pause();
      setPlayingAudioId(null);
    }
    setActivePart(nextPart);
    setSubmitted(false);
  };

  const handlePlayAudio = async (item: ListeningItem) => {
    setAudioErrors((prev) => ({ ...prev, [item.id]: '' }));

    if (playingAudioId === item.id && audioRef.current) {
      audioRef.current.pause();
      setPlayingAudioId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      setPlayingAudioId(null);
    }

    try {
      let url = audioUrls[item.id];
      if (!url) {
        setLoadingAudioId(item.id);
        url = await fetchTtsAudio({
          cacheKey: item.id,
          mode: item.mode,
          text: item.scriptText,
          voiceName: item.voiceName || 'Kore',
          style: item.narratorStyle,
          dialogueLines: item.dialogueLines,
        });
        setAudioUrls((prev) => ({ ...prev, [item.id]: url }));
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setPlayingAudioId(null);
      audio.onerror = () => {
        setPlayingAudioId(null);
        setAudioErrors((prev) => ({
          ...prev,
          [item.id]: 'Không thể phát tệp âm thanh trên trình duyệt.',
        }));
      };
      await audio.play();
      setPlayingAudioId(item.id);

      if (!submitted && !timerRunning && timeLeft === 2400) {
        setTimerRunning(true);
      }
    } catch (err) {
      setAudioErrors((prev) => ({
        ...prev,
        [item.id]:
          err instanceof Error ? err.message : 'Lỗi tạo âm thanh từ Gemini TTS. Vui lòng thử lại.',
      }));
    } finally {
      setLoadingAudioId(null);
    }
  };

  const handleSelectOption = (questionId: string, optIdx: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optIdx }));
  };

  const handleSubmit = () => {
    setTimerRunning(false);
    setSubmitted(true);
    const correctCount = allQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
    const totalQuestions = allQuestions.length;
    const vstepScore = convertListeningScore(correctCount, totalQuestions);
    const label =
      activePart === 'all'
        ? 'Đề Listening đầy đủ (35 câu)'
        : activePart === 1
        ? 'Listening Part 1 (8 câu)'
        : activePart === 2
        ? 'Listening Part 2 (3 hội thoại · 12 câu)'
        : 'Listening Part 3 (3 bài nói · 15 câu)';

    onRecordAttempt({
      id: `${Date.now()}`,
      mode: activePart === 'all' ? 'full' : 'part',
      label,
      correctCount,
      totalQuestions,
      vstepScore,
      cefrLevel: getCefrBand(vstepScore),
      timestamp: new Date().toISOString(),
    });
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
    setTimerRunning(false);
    setTimeLeft(2400);
  };

  const toggleTranscript = (itemId: string) => {
    setVisibleTranscripts((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const correctTotal = allQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
  const vstepScore = convertListeningScore(correctTotal, allQuestions.length);
  const cefrBand = getCefrBand(vstepScore);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCCB] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
            Kỹ năng Listening · 3 Phần · 35 Câu chuẩn VSTEP
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#1C1917]">
            Luyện Nghe Hội thoại &amp; Bài giảng AI
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Part 1 (8 thông báo ngắn), Part 2 (3 hội thoại 2 người · 12 câu), Part 3 (3 bài nói học thuật · 15 câu)
            với giọng đọc &amp; hội thoại AI.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E8DCCB] bg-white p-1">
          {[
            { id: 1 as const, label: 'Part 1 (8 câu)' },
            { id: 2 as const, label: 'Part 2 (3 × 4 = 12 câu)' },
            { id: 3 as const, label: 'Part 3 (3 × 5 = 15 câu)' },
            { id: 'all' as const, label: 'Đủ 35 câu' },
          ].map((tab) => (
            <button
              key={String(tab.id)}
              type="button"
              onClick={() => handleChangePart(tab.id)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activePart === tab.id ? 'bg-[#EA580C] text-white' : 'text-[#57534E] hover:bg-[#FEF7EA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timer & Submit Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8DCCB] bg-white p-4">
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
              40 phút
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
                setTimeLeft(2400);
              }}
              className="text-[#78716C] hover:text-[#1C1917]"
              aria-label="Đặt lại đồng hồ 40 phút"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
          <span className="text-xs text-[#57534E]">
            Quy định phần thi Nghe: <strong>40 phút</strong> (nhấn Phát âm thanh AI để nghe).
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-semibold text-[#57534E] tabular-nums">
            Đã trả lời: {answeredCount}/{allQuestions.length}
          </span>
          {submitted ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E8DCCB] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Làm lại</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="min-h-[40px] rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
            >
              Nộp bài &amp; Xem đáp án
            </button>
          )}
        </div>
      </div>

      {timeLeft === 0 && !submitted && (
        <div className="mt-4 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs font-semibold text-[#B91C1C]">
          Đã hết 40 phút làm bài phần thi Listening. Hãy nhấn “Nộp bài &amp; Xem đáp án” để xem kết quả!
        </div>
      )}

      {submitted && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F59E0B]/50 bg-[#FEF7EA] p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">Kết quả Listening VSTEP</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#1C1917]">
              Đúng {correctTotal} / {allQuestions.length} câu · {getCefrLabel(cefrBand)}
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Quy đổi thang VSTEP: ({correctTotal} / {allQuestions.length}) × 10 = {vstepScore.toFixed(1)} điểm (làm
              tròn 0.5)
            </p>
          </div>
          <div className="text-right">
            <span className="font-display text-4xl font-bold text-[#EA580C] tabular-nums">
              {vstepScore.toFixed(1)}
            </span>
            <span className="ml-1 text-sm font-semibold text-[#78716C]">/ 10</span>
          </div>
        </div>
      )}

      {/* Audio Sections */}
      <div className="mt-6 space-y-6">
        {visibleItems.map((item) => {
          const isLoading = loadingAudioId === item.id;
          const isPlaying = playingAudioId === item.id;
          const itemError = audioErrors[item.id];
          const showTranscript = !!visibleTranscripts[item.id];

          return (
            <section key={item.id} className="rounded-2xl border border-[#E8DCCB] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4ECE1] pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Part {item.part} · {item.mode === 'dialogue' ? 'Hội thoại 2 người' : 'Độc thoại / Thông báo'}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#1C1917]">{item.title}</h2>
                  <p className="mt-0.5 text-xs text-[#78716C]">{item.contextVi}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handlePlayAudio(item)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C2410C] disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                        <span>Đang tạo audio AI...</span>
                      </>
                    ) : isPlaying ? (
                      <>
                        <Pause className="h-4 w-4" />
                        <span>Tạm dừng</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        <span>{audioUrls[item.id] ? 'Phát lại audio' : 'Phát âm thanh AI'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleTranscript(item.id)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E8DCCB] bg-[#FFFDF8] px-3.5 py-2 text-xs font-semibold text-[#57534E] hover:border-[#EA580C] hover:text-[#1C1917]"
                  >
                    {showTranscript ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{showTranscript ? 'Ẩn lời thoại' : 'Xem lời thoại'}</span>
                  </button>
                </div>
              </div>

              {audioUrls[item.id] && (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] px-3.5 py-2">
                  <Volume2 className="h-4 w-4 shrink-0 text-[#EA580C]" />
                  <audio controls src={audioUrls[item.id]} className="h-8 w-full" />
                </div>
              )}

              {itemError && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{itemError}</span>
                </div>
              )}

              {showTranscript && (
                <div className="mt-4 rounded-xl border border-[#E8DCCB] bg-[#FFFDF8] p-4 text-sm leading-relaxed text-[#1C1917]">
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Transcript (Lời thoại tham khảo)
                  </p>
                  <p className="whitespace-pre-line">{item.transcriptDisplay}</p>
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {item.questions.map((q) => {
                  const selectedOpt = answers[q.id];
                  const isCorrect = selectedOpt === q.correctIndex;
                  return (
                    <div key={q.id} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        <span className="mr-1.5 font-mono text-xs font-bold text-[#EA580C]">Q{q.number}.</span>
                        {q.questionText}
                      </p>
                      <div className="mt-3 space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const letter = ['A', 'B', 'C', 'D'][optIdx];
                          const isSelected = selectedOpt === optIdx;
                          const isAnswer = optIdx === q.correctIndex;
                          let styleClass =
                            'border-[#E8DCCB] bg-white text-[#1C1917] hover:border-[#EA580C]';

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
                              className={`flex min-h-[40px] w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${styleClass}`}
                            >
                              <span className="font-mono font-bold">{letter}.</span>
                              <span className="flex-1">{opt}</span>
                              {submitted && isAnswer && (
                                <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                              )}
                              {submitted && isSelected && !isAnswer && (
                                <CircleX className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {submitted && (
                        <p
                          className={`mt-3 rounded-lg p-2.5 text-xs leading-relaxed ${
                            isCorrect ? 'bg-[#F0FDF4] text-[#166534]' : 'bg-[#FFFBEB] text-[#78350F]'
                          }`}
                        >
                          <strong>Giải thích:</strong> {q.explanationVi}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
