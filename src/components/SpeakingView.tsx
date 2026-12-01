import { useEffect, useRef, useState } from 'react';
import {
  CircleAlert,
  CircleCheck,
  Clock,
  Eye,
  EyeOff,
  LoaderCircle,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { speakingTopics } from '../data';
import type { SpeakingAttempt, SpeakingEvaluationResult, TargetLevel } from '../types';
import { blobToDataUrl, fetchTtsAudio, formatTimer } from '../utils/vstep';

interface SpeakingViewProps {
  studiedTopicIds: string[];
  onMarkStudied: (topicId: string) => void;
  onRecordAttempt: (attempt: SpeakingAttempt) => void;
}

const PART_TIMERS: Record<1 | 2 | 3, { prepSeconds: number; speakSeconds: number }> = {
  1: { prepSeconds: 0, speakSeconds: 180 },
  2: { prepSeconds: 60, speakSeconds: 180 },
  3: { prepSeconds: 60, speakSeconds: 240 },
};

export function SpeakingView({ studiedTopicIds, onMarkStudied, onRecordAttempt }: SpeakingViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'core' | 'recent'>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(speakingTopics[0].id);
  const [activePart, setActivePart] = useState<1 | 2 | 3>(1);
  const [part1QuestionIdx, setPart1QuestionIdx] = useState<number>(0);
  const [part3FocusIdx, setPart3FocusIdx] = useState<number>(0);
  const [sampleLevel, setSampleLevel] = useState<TargetLevel>('B1');
  const [targetLevel, setTargetLevel] = useState<TargetLevel>('B2');
  const [showSuggestedAnswer, setShowSuggestedAnswer] = useState<boolean>(false);

  const [timerPhase, setTimerPhase] = useState<'prep' | 'speak' | 'done'>('speak');
  const [timeLeft, setTimeLeft] = useState<number>(180);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedMimeType, setRecordedMimeType] = useState<string>('audio/webm');
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string>('');
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluationResult | null>(null);

  const [ttsLoadingKey, setTtsLoadingKey] = useState<string | null>(null);
  const [ttsPlayingKey, setTtsPlayingKey] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);
  const recordIntervalRef = useRef<number | null>(null);

  const filteredTopics = speakingTopics.filter(
    (t) => categoryFilter === 'all' || t.category === categoryFilter
  );
  const currentTopic = speakingTopics.find((t) => t.id === selectedTopicId) || speakingTopics[0];

  useEffect(() => {
    onMarkStudied(currentTopic.id);
  }, [currentTopic.id, onMarkStudied]);

  useEffect(() => {
    return () => {
      if (recordIntervalRef.current) window.clearInterval(recordIntervalRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  const resetTimerForPart = (part: 1 | 2 | 3) => {
    const cfg = PART_TIMERS[part];
    setTimerRunning(false);
    if (cfg.prepSeconds > 0) {
      setTimerPhase('prep');
      setTimeLeft(cfg.prepSeconds);
    } else {
      setTimerPhase('speak');
      setTimeLeft(cfg.speakSeconds);
    }
  };

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerPhase === 'prep') {
            setTimerPhase('speak');
            return PART_TIMERS[activePart].speakSeconds;
          }
          setTimerRunning(false);
          setTimerPhase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerPhase, activePart]);

  const stopRecording = () => {
    if (recordIntervalRef.current) {
      window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setTimerRunning(false);
  };

  useEffect(() => {
    if (timerPhase === 'done' && isRecording) {
      stopRecording();
    }
  }, [timerPhase, isRecording]);

  const clearRecording = () => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl(null);
    setRecordSeconds(0);
    setEvaluation(null);
    setEvalError(null);
  };

  const stopSampleAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setTtsPlayingKey(null);
    }
  };

  const handleSelectTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setPart1QuestionIdx(0);
    setPart3FocusIdx(0);
    setTranscript('');
    setShowSuggestedAnswer(false);
    stopSampleAudio();
    clearRecording();
    resetTimerForPart(activePart);
  };

  const handleSelectPart = (part: 1 | 2 | 3) => {
    setActivePart(part);
    setEvaluation(null);
    setEvalError(null);
    setShowSuggestedAnswer(false);
    stopSampleAudio();
    resetTimerForPart(part);
  };

  const getActivePromptInfo = (): { partLabel: string; promptText: string } => {
    if (activePart === 1) {
      const topicIdx = part1QuestionIdx < 3 ? 0 : 1;
      const qIdx = part1QuestionIdx % 3;
      const t = currentTopic.part1.topics[topicIdx];
      return {
        partLabel: `Part 1 (${t.topicName})`,
        promptText: t.questions[qIdx],
      };
    }
    if (activePart === 2) {
      return {
        partLabel: 'Part 2 (Solution Discussion)',
        promptText: `${currentTopic.part2.situation}\nOptions: ${currentTopic.part2.options.join(' | ')}`,
      };
    }
    if (part3FocusIdx === 0) {
      return {
        partLabel: 'Part 3 (Topic Development Mindmap)',
        promptText: `${currentTopic.part3.topicStatement} | Ideas: ${currentTopic.part3.mindmapIdeas.join(', ')}, [Your own idea]`,
      };
    }
    return {
      partLabel: `Part 3 (Follow-up Q${part3FocusIdx})`,
      promptText: currentTopic.part3.followUpQuestions[part3FocusIdx - 1],
    };
  };

  const getCurrentSamples = () => {
    if (activePart === 1) {
      return currentTopic.part1.samples[part1QuestionIdx] || currentTopic.part1.samples[0];
    }
    if (activePart === 2) {
      return currentTopic.part2.samples;
    }
    if (part3FocusIdx === 0) {
      return currentTopic.part3.samples;
    }
    return currentTopic.part3.followUpSamples[part3FocusIdx - 1] || currentTopic.part3.followUpSamples[0];
  };

  const startRecording = async () => {
    setEvalError(null);
    setEvaluation(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setEvalError(
        'Trình duyệt không hỗ trợ ghi âm micro. Bạn vẫn có thể gõ trực tiếp câu trả lời vào ô bên dưới để AI chấm điểm.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType =
        ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) =>
          MediaRecorder.isTypeSupported(m)
        ) || '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) chunksRef.current.push(evt.data);
      };
      recorder.onstop = () => {
        const finalType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalType });
        setRecordedBlob(blob);
        setRecordedMimeType(finalType.split(';')[0]);
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setRecordSeconds(0);
      recordIntervalRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);

      if (timerPhase === 'prep' || timerPhase === 'done') {
        setTimerPhase('speak');
        setTimeLeft(PART_TIMERS[activePart].speakSeconds);
      }
      setTimerRunning(true);

      const win = window as unknown as {
        SpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          start: () => void;
          stop: () => void;
        };
        webkitSpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          start: () => void;
          stop: () => void;
        };
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = 'en-US';
          rec.onresult = (event) => {
            let text = '';
            for (let i = 0; i < event.results.length; i++) {
              text += `${event.results[i][0].transcript} `;
            }
            setTranscript(text.trim());
          };
          rec.onerror = () => {};
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // ignore speech recognition errors
        }
      }
    } catch (err) {
      setEvalError(
        err instanceof Error
          ? `Không truy cập được micro (${err.message}). Vui lòng cấp quyền micro hoặc nhập câu trả lời bằng văn bản.`
          : 'Không thể bật micro. Vui lòng kiểm tra quyền trình duyệt.'
      );
    }
  };

  const evaluateSpeaking = async () => {
    setEvalError(null);
    if (!recordedBlob && !transcript.trim()) {
      setEvalError('Vui lòng ghi âm giọng nói hoặc nhập nội dung câu trả lời tiếng Anh trước khi chấm.');
      return;
    }
    setIsEvaluating(true);
    try {
      const promptInfo = getActivePromptInfo();
      let audioBase64: string | undefined;
      if (recordedBlob) {
        audioBase64 = await blobToDataUrl(recordedBlob);
      }
      const res = await fetch('/api/speaking/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: recordedBlob ? recordedMimeType : undefined,
          transcript: transcript.trim(),
          part: promptInfo.partLabel,
          topicTitle: currentTopic.title,
          prompt: promptInfo.promptText,
          targetLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Lỗi chấm bài Speaking từ máy chủ.');
      }
      const result = data as SpeakingEvaluationResult;
      setEvaluation(result);
      if (result.transcript) {
        setTranscript(result.transcript);
      }
      onRecordAttempt({
        id: `${Date.now()}`,
        topicId: currentTopic.id,
        topicTitle: `${currentTopic.code}: ${currentTopic.title}`,
        partLabel: promptInfo.partLabel,
        score: result.overallScore,
        cefrLevel: result.cefrLevel,
        criteria: {
          fluency: result.criteria.fluencyCoherence.score,
          lexical: result.criteria.lexicalResource.score,
          grammar: result.criteria.grammaticalRange.score,
          pronunciation: result.criteria.pronunciationAccuracy.score,
        },
        transcript: result.transcript,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Không thể kết nối máy chủ chấm bài.');
    } finally {
      setIsEvaluating(false);
    }
  };

  const handlePlaySample = async (cacheKey: string, sampleText: string) => {
    setTtsError(null);
    if (ttsPlayingKey === cacheKey && audioRef.current) {
      audioRef.current.pause();
      setTtsPlayingKey(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      setTtsPlayingKey(null);
    }
    setTtsLoadingKey(cacheKey);
    try {
      const url = await fetchTtsAudio({
        cacheKey,
        mode: 'single',
        text: sampleText,
        voiceName: 'Kore',
        style: 'Natural, confident VSTEP speaking exam candidate response at moderate clear pace',
      });
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setTtsPlayingKey(null);
      audio.onerror = () => {
        setTtsPlayingKey(null);
        setTtsError('Không thể phát âm thanh mẫu.');
      };
      await audio.play();
      setTtsPlayingKey(cacheKey);
    } catch (err) {
      setTtsError(err instanceof Error ? err.message : 'Lỗi tải giọng đọc mẫu AI.');
    } finally {
      setTtsLoadingKey(null);
    }
  };

  const currentSamples = getCurrentSamples();
  const displayedSample = sampleLevel === 'B1' ? currentSamples.b1 : currentSamples.b2;
  const sampleCacheKey = `${currentTopic.id}-p${activePart}-${part1QuestionIdx}-${part3FocusIdx}-${sampleLevel}`;

  const part1QuestionsFlat = [
    ...currentTopic.part1.topics[0].questions.map((q, idx) => ({
      globalIdx: idx,
      topicName: currentTopic.part1.topics[0].topicName,
      question: q,
    })),
    ...currentTopic.part1.topics[1].questions.map((q, idx) => ({
      globalIdx: idx + 3,
      topicName: currentTopic.part1.topics[1].topicName,
      question: q,
    })),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCCB] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
            Kỹ năng Speaking · Chuẩn 3 phần VSTEP
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#1C1917]">
            Phòng luyện Nói &amp; Chấm giọng nói AI
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Trọn bộ 11 chủ đề cốt lõi &amp; 5 đề thi gần nhất — ghi âm trực tiếp, nhận diện giọng nói, chấm điểm 4
            tiêu chí và tham khảo bài mẫu B1 · B2.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#E8DCCB] bg-white p-1">
          {[
            { id: 'all' as const, label: `Tất cả (${speakingTopics.length})` },
            { id: 'core' as const, label: '11 Chủ đề chính' },
            { id: 'recent' as const, label: '5 Đề gần nhất' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === tab.id ? 'bg-[#EA580C] text-white' : 'text-[#57534E] hover:bg-[#FEF7EA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-4">
            <h2 className="font-display text-base font-bold text-[#1C1917]">Danh sách bộ đề Speaking</h2>
            <div className="mt-3 max-h-[560px] space-y-1.5 overflow-y-auto pr-1">
              {filteredTopics.map((topic) => {
                const isSelected = topic.id === currentTopic.id;
                const isStudied = studiedTopicIds.includes(topic.id);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelectTopic(topic.id)}
                    className={`flex w-full items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      isSelected ? 'border-[#EA580C] bg-[#FEF7EA]' : 'border-transparent hover:bg-[#FFFDF8]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#B45309]">{topic.code}</p>
                      <p className="mt-0.5 text-sm font-semibold text-[#1C1917]">{topic.title}</p>
                      <p className="text-xs text-[#78716C]">{topic.titleVi}</p>
                    </div>
                    {isStudied && <CircleCheck className="mt-1 h-4 w-4 shrink-0 text-[#16A34A]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <main className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4ECE1] pb-4">
              <div>
                <p className="text-xs font-semibold text-[#B45309]">
                  {currentTopic.code} · {currentTopic.titleVi}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#1C1917]">{currentTopic.title}</h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {([1, 2, 3] as const).map((partNum) => (
                  <button
                    key={partNum}
                    type="button"
                    onClick={() => handleSelectPart(partNum)}
                    className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                      activePart === partNum
                        ? 'bg-[#EA580C] text-white'
                        : 'border border-[#E8DCCB] bg-[#FFFDF8] text-[#57534E] hover:border-[#EA580C]'
                    }`}
                  >
                    {partNum === 1 && 'Part 1 · 6 Câu hỏi'}
                    {partNum === 2 && 'Part 2 · Thảo luận giải pháp'}
                    {partNum === 3 && 'Part 3 · Phát triển chủ đề'}
                  </button>
                ))}
              </div>
            </div>

            {activePart === 1 && (
              <div className="mt-5 space-y-4">
                <p className="text-xs font-medium text-[#78716C]">
                  Part 1: Social Interaction (3 phút nói) — Trả lời 6 câu hỏi thuộc 2 chủ đề khác nhau. Chọn từng câu
                  hỏi bên dưới để luyện nói:
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[0, 1].map((groupIdx) => {
                    const topicGroup = currentTopic.part1.topics[groupIdx];
                    const items = part1QuestionsFlat.filter((q) =>
                      groupIdx === 0 ? q.globalIdx < 3 : q.globalIdx >= 3
                    );
                    return (
                      <div key={topicGroup.topicName} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                          Topic {groupIdx + 1}: {topicGroup.topicName}
                        </p>
                        <div className="mt-2.5 space-y-2">
                          {items.map((item) => {
                            const selected = item.globalIdx === part1QuestionIdx;
                            return (
                              <button
                                key={item.globalIdx}
                                type="button"
                                onClick={() => {
                                  setPart1QuestionIdx(item.globalIdx);
                                  setEvaluation(null);
                                  setShowSuggestedAnswer(false);
                                  stopSampleAudio();
                                }}
                                className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                                  selected
                                    ? 'border-[#EA580C] bg-[#FEF7EA] font-semibold text-[#1C1917]'
                                    : 'border-[#E8DCCB] bg-white text-[#57534E] hover:border-[#F59E0B]'
                                }`}
                              >
                                <span className="mr-1.5 font-mono text-xs font-bold text-[#EA580C]">
                                  Q{item.globalIdx + 1}.
                                </span>
                                {item.question}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activePart === 2 && (
              <div className="mt-5 space-y-4">
                <p className="text-xs font-medium text-[#78716C]">
                  Part 2: Solution Discussion (1 phút chuẩn bị → 3 phút nói) — Chọn 1 phương án tối ưu và lập luận bảo
                  vệ lựa chọn.
                </p>
                <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FEF7EA]/70 p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">Tình huống (Situation)</p>
                  <p className="mt-2 text-base font-medium leading-relaxed text-[#1C1917]">
                    {currentTopic.part2.situation}
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {currentTopic.part2.options.map((opt, idx) => (
                      <div
                        key={opt}
                        className="rounded-xl border border-[#E8DCCB] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1C1917]"
                      >
                        <span className="mr-1.5 font-mono text-xs text-[#EA580C]">0{idx + 1}.</span>
                        {opt}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activePart === 3 && (
              <div className="mt-5 space-y-5">
                <p className="text-xs font-medium text-[#78716C]">
                  Part 3: Topic Development (1 phút suy nghĩ → 4 phút nói) — Trình bày chủ đề theo sơ đồ tư duy Mindmap
                  kết hợp ý tưởng cá nhân, sau đó trả lời 3 câu hỏi mở rộng.
                </p>

                <div className="rounded-2xl border border-[#E8DCCB] bg-[#FFFDF8] p-5">
                  <p className="text-center text-sm font-semibold text-[#1C1917]">
                    {currentTopic.part3.topicStatement}
                  </p>
                  <div className="mt-4 grid grid-cols-1 items-center gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#E8DCCB] bg-white p-3 text-center text-sm font-medium text-[#1C1917]">
                      {currentTopic.part3.mindmapIdeas[0]}
                    </div>
                    <div className="flex flex-col gap-3">
                      <div className="rounded-xl border border-[#E8DCCB] bg-white p-3 text-center text-sm font-medium text-[#1C1917]">
                        {currentTopic.part3.mindmapIdeas[1]}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPart3FocusIdx(0);
                          setEvaluation(null);
                          setShowSuggestedAnswer(false);
                          stopSampleAudio();
                        }}
                        className={`rounded-xl px-4 py-3 text-center font-display text-sm font-bold transition-colors ${
                          part3FocusIdx === 0
                            ? 'bg-[#EA580C] text-white shadow-sm'
                            : 'bg-[#1C1917] text-white hover:bg-[#EA580C]'
                        }`}
                      >
                        {currentTopic.title.toUpperCase()}
                      </button>
                      <div className="rounded-xl border border-[#E8DCCB] bg-white p-3 text-center text-sm font-medium text-[#1C1917]">
                        {currentTopic.part3.mindmapIdeas[2]}
                      </div>
                    </div>
                    <div className="rounded-xl border border-dashed border-[#D97706] bg-[#FEF7EA] p-3 text-center text-sm font-semibold text-[#B45309]">
                      [Your own idea]
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                    Chọn nội dung luyện nói:
                  </p>
                  <div className="mt-2 space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPart3FocusIdx(0);
                        setEvaluation(null);
                        setShowSuggestedAnswer(false);
                        stopSampleAudio();
                      }}
                      className={`w-full rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                        part3FocusIdx === 0
                          ? 'border-[#EA580C] bg-[#FEF7EA] font-semibold text-[#1C1917]'
                          : 'border-[#E8DCCB] bg-white text-[#57534E]'
                      }`}
                    >
                      Bài nói chính theo Mindmap: “{currentTopic.part3.topicStatement}”
                    </button>
                    {currentTopic.part3.followUpQuestions.map((fq, idx) => (
                      <button
                        key={fq}
                        type="button"
                        onClick={() => {
                          setPart3FocusIdx(idx + 1);
                          setEvaluation(null);
                          setShowSuggestedAnswer(false);
                          stopSampleAudio();
                        }}
                        className={`w-full rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                          part3FocusIdx === idx + 1
                            ? 'border-[#EA580C] bg-[#FEF7EA] font-semibold text-[#1C1917]'
                            : 'border-[#E8DCCB] bg-white text-[#57534E]'
                        }`}
                      >
                        <span className="mr-1.5 font-mono text-xs text-[#EA580C]">Follow-up Q{idx + 1}:</span>
                        {fq}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Recording & AI Evaluation Card */}
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#1C1917]">Thu âm bài nói &amp; Chấm điểm AI</h3>
                <p className="text-xs text-[#78716C]">
                  Hệ thống nhận diện giọng nói trực tiếp từ bản ghi âm và chấm theo 4 tiêu chí VSTEP (0–10).
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-[#57534E]">Mục tiêu:</span>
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
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8DCCB] bg-[#FEF7EA]/70 px-4 py-3">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 shrink-0 text-[#EA580C]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    {activePart === 1 &&
                      (timerPhase === 'done'
                        ? 'Part 1 · Đã hết 3 phút nói'
                        : 'Part 1 · Thời gian nói (03:00)')}
                    {activePart === 2 &&
                      (timerPhase === 'prep'
                        ? 'Part 2 · Giai đoạn 1/2: Suy nghĩ (01:00)'
                        : timerPhase === 'speak'
                        ? 'Part 2 · Giai đoạn 2/2: Trình bày nói (03:00)'
                        : 'Part 2 · Đã hết thời gian thi')}
                    {activePart === 3 &&
                      (timerPhase === 'prep'
                        ? 'Part 3 · Giai đoạn 1/2: Suy nghĩ (01:00)'
                        : timerPhase === 'speak'
                        ? 'Part 3 · Giai đoạn 2/2: Trình bày nói (04:00)'
                        : 'Part 3 · Đã hết thời gian thi')}
                  </p>
                  <p className="text-[11px] text-[#57534E]">
                    {activePart === 1
                      ? 'Đếm ngược liên tục 3 phút trả lời Part 1.'
                      : activePart === 2
                      ? 'Tự động đếm ngược 1 phút suy nghĩ rồi chuyển sang 3 phút nói.'
                      : 'Tự động đếm ngược 1 phút suy nghĩ rồi chuyển sang 4 phút nói.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`font-mono text-xl font-bold tabular-nums ${
                    timerPhase === 'done'
                      ? 'text-[#DC2626]'
                      : timerPhase === 'prep'
                      ? 'text-[#B45309]'
                      : 'text-[#EA580C]'
                  }`}
                >
                  {formatTimer(timeLeft)}
                </span>
                {timerPhase !== 'done' && (
                  <button
                    type="button"
                    onClick={() => setTimerRunning((prev) => !prev)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E8DCCB] bg-white px-2.5 py-1 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C]"
                  >
                    {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{timerRunning ? 'Tạm dừng' : 'Bắt đầu giờ'}</span>
                  </button>
                )}
                {activePart !== 1 && timerPhase === 'prep' && (
                  <button
                    type="button"
                    onClick={() => {
                      setTimerPhase('speak');
                      setTimeLeft(PART_TIMERS[activePart].speakSeconds);
                      setTimerRunning(true);
                    }}
                    className="inline-flex min-h-[34px] items-center rounded-lg bg-[#1C1917] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#EA580C]"
                  >
                    Chuyển sang nói ngay
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => resetTimerForPart(activePart)}
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#E8DCCB] bg-white px-2 text-[#78716C] hover:text-[#1C1917]"
                  aria-label="Đặt lại đồng hồ"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {isRecording ? (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <Square className="h-4 w-4" />
                  <span>Dừng ghi ({formatTimer(recordSeconds)})</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startRecording}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C]"
                >
                  <Mic className="h-4 w-4" />
                  <span>Bắt đầu ghi âm</span>
                </button>
              )}

              <button
                type="button"
                disabled={isEvaluating || isRecording}
                onClick={evaluateSpeaking}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EA580C] bg-[#FEF7EA] px-5 py-2.5 text-sm font-semibold text-[#C2410C] transition-colors hover:bg-[#FDE68A]/50 disabled:opacity-50"
              >
                {isEvaluating ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    <span>Đang nhận diện &amp; chấm điểm...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Chấm điểm AI ngay</span>
                  </>
                )}
              </button>

              {(recordedBlob || transcript) && !isRecording && (
                <button
                  type="button"
                  onClick={() => {
                    setTranscript('');
                    clearRecording();
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#78716C] hover:text-[#1C1917]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Làm lại</span>
                </button>
              )}
            </div>

            {recordedUrl && (
              <div className="mt-4 rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3">
                <p className="mb-1.5 text-xs font-semibold text-[#57534E]">
                  Nghe lại bản ghi âm của bạn ({formatTimer(recordSeconds)}):
                </p>
                <audio controls src={recordedUrl} className="h-9 w-full" />
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="speaking-transcript" className="block text-xs font-semibold text-[#57534E]">
                Bản chép lời nói (tự động nhận diện hoặc nhập/chỉnh sửa trực tiếp):
              </label>
              <textarea
                id="speaking-transcript"
                rows={4}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Nhấn 'Bắt đầu ghi âm' để nói tiếng Anh, hoặc gõ câu trả lời tiếng Anh của bạn tại đây để AI đánh giá..."
                className="mt-1.5 w-full rounded-xl border border-[#E8DCCB] bg-[#FFFDF8] p-3.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            {evalError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-3.5 text-sm text-[#B91C1C]">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{evalError}</span>
              </div>
            )}

            {evaluation && (
              <div className="mt-6 space-y-5 border-t border-[#F4ECE1] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FEF7EA] p-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                      Kết quả chấm điểm Speaking AI
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#57534E]">
                      Trình độ ước đạt: <strong className="text-[#1C1917]">{evaluation.cefrLevel}</strong>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-display text-3xl font-bold text-[#EA580C] tabular-nums">
                      {evaluation.overallScore.toFixed(1)}
                    </span>
                    <span className="ml-1 text-sm font-semibold text-[#78716C]">/ 10</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { title: 'Fluency & Coherence (Độ trôi chảy)', item: evaluation.criteria.fluencyCoherence },
                    { title: 'Lexical Resource (Từ vựng)', item: evaluation.criteria.lexicalResource },
                    { title: 'Grammatical Range (Ngữ pháp)', item: evaluation.criteria.grammaticalRange },
                    {
                      title: 'Pronunciation & Naturalness (Phát âm)',
                      item: evaluation.criteria.pronunciationAccuracy,
                    },
                  ].map((crit) => (
                    <div key={crit.title} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1C1917]">{crit.title}</span>
                        <span className="font-mono text-sm font-bold text-[#EA580C] tabular-nums">
                          {crit.item.score.toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">{crit.item.comment}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#16A34A]/25 bg-[#F0FDF4]/60 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">Điểm mạnh</p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#1C1917]">
                      {evaluation.strengths.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">Cần cải thiện</p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#1C1917]">
                      {evaluation.improvements.map((imp) => (
                        <li key={imp}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E8DCCB] bg-[#FFFDF8] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Gợi ý nâng cấp chính bài nói của bạn theo 2 cấp độ B1 · B2
                  </p>
                  <div className="mt-3 space-y-3 text-sm">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#B45309]">B1 · </span>
                      <span className="text-[#1C1917]">{evaluation.upgradedVersion.b1}</span>
                    </div>
                    <div className="border-t border-[#F4ECE1] pt-2.5">
                      <span className="font-mono text-xs font-bold text-[#EA580C]">B2 · </span>
                      <span className="text-[#1C1917]">{evaluation.upgradedVersion.b2}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Collapsible Suggested Answer Module (Hidden by default until clicking "Xem đáp án") */}
          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#1C1917]">
                  Đáp án gợi ý &amp; Bài nói mẫu B1 · B2
                </h3>
                <p className="text-xs text-[#78716C]">
                  {showSuggestedAnswer
                    ? 'So sánh cách triển khai ý và từ vựng giữa 2 cấp độ B1 và B2 cho câu hỏi hiện tại.'
                    : 'Phần trả lời gợi ý đang được ẩn để bạn tự luyện nói trước. Nhấn “Xem đáp án” để mở.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (showSuggestedAnswer) stopSampleAudio();
                  setShowSuggestedAnswer((prev) => !prev);
                }}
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
              <div className="mt-5 border-t border-[#F4ECE1] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Đáp án gợi ý trình độ {sampleLevel}
                  </span>
                  <div className="flex items-center gap-2">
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
                        Mẫu {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                      Bài nói mẫu {sampleLevel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePlaySample(sampleCacheKey, displayedSample)}
                      disabled={ttsLoadingKey === sampleCacheKey}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E8DCCB] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] disabled:opacity-60"
                    >
                      {ttsLoadingKey === sampleCacheKey ? (
                        <>
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                          <span>Đang tạo giọng đọc...</span>
                        </>
                      ) : ttsPlayingKey === sampleCacheKey ? (
                        <>
                          <Pause className="h-3.5 w-3.5 text-[#EA580C]" />
                          <span>Tạm dừng</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-[#EA580C]" />
                          <span>Nghe mẫu AI</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-[#1C1917]">{displayedSample}</p>
                  {ttsError && <p className="mt-2 text-xs text-[#DC2626]">{ttsError}</p>}
                </div>

                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                    Từ vựng &amp; Collocations chủ đề {currentTopic.title}
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {currentTopic.vocabulary.map((v) => (
                      <div
                        key={v.term}
                        className="flex items-baseline justify-between gap-2 rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <span className="font-semibold text-[#1C1917]">{v.term}</span>
                          <p className="text-xs text-[#57534E]">{v.meaningVi}</p>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#EA580C]">{v.level}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
