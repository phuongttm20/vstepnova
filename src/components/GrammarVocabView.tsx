import { useMemo, useState } from 'react';
import { BookMarked, CircleCheck, CircleX, GraduationCap, Layers, Mic, PenTool, RotateCcw } from 'lucide-react';
import { grammarTopics, vocabTopics } from '../data';
import type { ExerciseRecord } from '../types';

interface GrammarVocabViewProps {
  completedGrammarIds: Record<string, ExerciseRecord>;
  completedVocabIds: Record<string, ExerciseRecord>;
  onRecordGrammar: (topicId: string, score: number, total: number) => void;
  onRecordVocab: (topicId: string, score: number, total: number) => void;
}

export function GrammarVocabView({
  completedGrammarIds,
  completedVocabIds,
  onRecordGrammar,
  onRecordVocab,
}: GrammarVocabViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'grammar' | 'vocabulary'>('grammar');
  const [selectedGrammarId, setSelectedGrammarId] = useState<string>(grammarTopics[0].id);
  const [selectedVocabId, setSelectedVocabId] = useState<string>(vocabTopics[0].id);

  const [grammarAnswers, setGrammarAnswers] = useState<Record<string, number>>({});
  const [grammarSubmitted, setGrammarSubmitted] = useState<Record<string, boolean>>({});

  const [findWordAnswers, setFindWordAnswers] = useState<Record<string, number>>({});
  const [matchWordAnswers, setMatchWordAnswers] = useState<Record<string, string>>({});
  const [matchSentenceAnswers, setMatchSentenceAnswers] = useState<Record<string, string>>({});
  const [vocabSubmitted, setVocabSubmitted] = useState<Record<string, boolean>>({});

  const currentGrammar = grammarTopics.find((t) => t.id === selectedGrammarId) || grammarTopics[0];
  const currentVocab = vocabTopics.find((t) => t.id === selectedVocabId) || vocabTopics[0];

  const matchWordOptions = useMemo(
    () => [...currentVocab.exercises.matchWord.map((item) => item.meaningVi)].reverse(),
    [currentVocab]
  );

  const matchSentenceOptions = useMemo(() => {
    const items = currentVocab.exercises.matchSentence.map((item) => item.secondHalf);
    return items.length <= 1 ? items : [...items.slice(1), items[0]];
  }, [currentVocab]);

  const handleSelectGrammarOpt = (exId: string, optIdx: number) => {
    if (grammarSubmitted[currentGrammar.id]) return;
    setGrammarAnswers((prev) => ({ ...prev, [exId]: optIdx }));
  };

  const handleSubmitGrammar = () => {
    setGrammarSubmitted((prev) => ({ ...prev, [currentGrammar.id]: true }));
    const score = currentGrammar.exercises.filter(
      (ex) => grammarAnswers[ex.id] === ex.correctIndex
    ).length;
    onRecordGrammar(currentGrammar.id, score, currentGrammar.exercises.length);
  };

  const handleResetGrammar = () => {
    setGrammarAnswers((prev) => {
      const next = { ...prev };
      for (const ex of currentGrammar.exercises) delete next[ex.id];
      return next;
    });
    setGrammarSubmitted((prev) => ({ ...prev, [currentGrammar.id]: false }));
  };

  const handleSubmitVocab = () => {
    setVocabSubmitted((prev) => ({ ...prev, [currentVocab.id]: true }));
    const findScore = currentVocab.exercises.findWord.filter(
      (ex) => findWordAnswers[ex.id] === ex.correctIndex
    ).length;
    const matchWordScore = currentVocab.exercises.matchWord.filter(
      (ex) => matchWordAnswers[ex.id] === ex.meaningVi
    ).length;
    const matchSentenceScore = currentVocab.exercises.matchSentence.filter(
      (ex) => matchSentenceAnswers[ex.id] === ex.secondHalf
    ).length;
    const total =
      currentVocab.exercises.findWord.length +
      currentVocab.exercises.matchWord.length +
      currentVocab.exercises.matchSentence.length;
    onRecordVocab(currentVocab.id, findScore + matchWordScore + matchSentenceScore, total);
  };

  const handleResetVocab = () => {
    setFindWordAnswers((prev) => {
      const next = { ...prev };
      for (const ex of currentVocab.exercises.findWord) delete next[ex.id];
      return next;
    });
    setMatchWordAnswers((prev) => {
      const next = { ...prev };
      for (const ex of currentVocab.exercises.matchWord) delete next[ex.id];
      return next;
    });
    setMatchSentenceAnswers((prev) => {
      const next = { ...prev };
      for (const ex of currentVocab.exercises.matchSentence) delete next[ex.id];
      return next;
    });
    setVocabSubmitted((prev) => ({ ...prev, [currentVocab.id]: false }));
  };

  const isGrammarSubmitted = !!grammarSubmitted[currentGrammar.id];
  const grammarScore = currentGrammar.exercises.filter(
    (ex) => grammarAnswers[ex.id] === ex.correctIndex
  ).length;

  const isVocabSubmitted = !!vocabSubmitted[currentVocab.id];
  const vocabTotal =
    currentVocab.exercises.findWord.length +
    currentVocab.exercises.matchWord.length +
    currentVocab.exercises.matchSentence.length;
  const vocabScore =
    currentVocab.exercises.findWord.filter((ex) => findWordAnswers[ex.id] === ex.correctIndex).length +
    currentVocab.exercises.matchWord.filter((ex) => matchWordAnswers[ex.id] === ex.meaningVi).length +
    currentVocab.exercises.matchSentence.filter((ex) => matchSentenceAnswers[ex.id] === ex.secondHalf).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCCB] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
            Nền tảng Ngôn ngữ VSTEP · Grammar and Vocabulary B1–B2
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#1C1917]">Grammar and Vocabulary</h1>
          <p className="mt-1 text-sm text-[#57534E]">
            10 chủ điểm ngữ pháp ứng dụng thẳng vào Speaking &amp; Writing, cùng bảng từ vựng B1–B2, collocations và bài
            tập tìm từ, nối từ, nối câu chấm tự động.
          </p>
        </div>

        <div className="flex rounded-xl border border-[#E8DCCB] bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('grammar')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeSubTab === 'grammar' ? 'bg-[#EA580C] text-white' : 'text-[#57534E] hover:bg-[#FEF7EA]'
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            <span>Grammar ({grammarTopics.length} chuyên đề)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('vocabulary')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeSubTab === 'vocabulary' ? 'bg-[#EA580C] text-white' : 'text-[#57534E] hover:bg-[#FEF7EA]'
            }`}
          >
            <BookMarked className="h-4 w-4" />
            <span>Vocabulary &amp; Collocations ({vocabTopics.length})</span>
          </button>
        </div>
      </div>

      {activeSubTab === 'grammar' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-[#E8DCCB] bg-white p-4">
              <h2 className="font-display text-base font-bold text-[#1C1917]">10 Chuyên đề Ngữ pháp VSTEP</h2>
              <div className="mt-3 space-y-1.5">
                {grammarTopics.map((topic) => {
                  const selected = topic.id === currentGrammar.id;
                  const record = completedGrammarIds[topic.id];
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setSelectedGrammarId(topic.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        selected ? 'border-[#EA580C] bg-[#FEF7EA]' : 'border-transparent hover:bg-[#FFFDF8]'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#B45309]">
                          Chuyên đề {topic.order} · {topic.titleEn}
                        </p>
                        <p className="text-sm font-semibold text-[#1C1917]">{topic.titleVi}</p>
                      </div>
                      {record && (
                        <span className="font-mono text-xs font-bold text-[#16A34A] tabular-nums">
                          {record.score}/{record.total}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          <main className="space-y-6 lg:col-span-8">
            <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                Chuyên đề {currentGrammar.order} · {currentGrammar.titleEn}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#1C1917]">{currentGrammar.titleVi}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{currentGrammar.summaryVi}</p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {currentGrammar.formulas.map((formula) => (
                  <div key={formula.label} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-3.5">
                    <p className="text-xs font-bold text-[#B45309]">{formula.label}</p>
                    <p className="mt-1 font-mono text-xs font-semibold text-[#1C1917]">{formula.structure}</p>
                    <p className="mt-1.5 text-xs italic text-[#57534E]">{formula.example}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Cách dùng trọng tâm</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-[#57534E]">
                    {currentGrammar.usagesVi.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Dấu hiệu nhận biết</p>
                  <p className="mt-2 font-mono text-xs leading-relaxed text-[#B45309]">
                    {currentGrammar.signalWords.join(' · ')}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
                <div className="flex items-center gap-2">
                  <Mic className="h-4 w-4 text-[#EA580C]" />
                  <h3 className="font-display text-lg font-bold text-[#1C1917]">Ứng dụng vào VSTEP Speaking</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{currentGrammar.vstepSpeakingApp.tipVi}</p>
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="rounded-lg border border-[#F4ECE1] bg-[#FFFDF8] p-2.5">
                    <span className="font-mono font-bold text-[#B45309]">B1 · </span>
                    {currentGrammar.vstepSpeakingApp.b1Example}
                  </div>
                  <div className="rounded-lg border border-[#F4ECE1] bg-[#FFFDF8] p-2.5">
                    <span className="font-mono font-bold text-[#EA580C]">B2 · </span>
                    {currentGrammar.vstepSpeakingApp.b2Example}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E8DCCB] bg-white p-5">
                <div className="flex items-center gap-2">
                  <PenTool className="h-4 w-4 text-[#EA580C]" />
                  <h3 className="font-display text-lg font-bold text-[#1C1917]">Ứng dụng vào VSTEP Writing</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{currentGrammar.vstepWritingApp.tipVi}</p>
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="rounded-lg border border-[#F4ECE1] bg-[#FFFDF8] p-2.5">
                    <span className="font-mono font-bold text-[#B45309]">B1 · </span>
                    {currentGrammar.vstepWritingApp.b1Example}
                  </div>
                  <div className="rounded-lg border border-[#F4ECE1] bg-[#FFFDF8] p-2.5">
                    <span className="font-mono font-bold text-[#EA580C]">B2 · </span>
                    {currentGrammar.vstepWritingApp.b2Example}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4ECE1] pb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#1C1917]">
                    Bài tập rèn luyện &amp; Chấm tự động
                  </h3>
                  <p className="text-xs text-[#78716C]">
                    Hoàn thành 5 câu trắc nghiệm để kiểm tra độ vững ngữ pháp và xem giải thích chi tiết.
                  </p>
                </div>

                {isGrammarSubmitted ? (
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-[#16A34A] tabular-nums">
                      Kết quả: {grammarScore}/{currentGrammar.exercises.length}
                    </span>
                    <button
                      type="button"
                      onClick={handleResetGrammar}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E8DCCB] px-3 py-1.5 text-xs font-semibold text-[#1C1917]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Làm lại</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitGrammar}
                    className="min-h-[40px] rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                  >
                    Chấm điểm ngay
                  </button>
                )}
              </div>

              <div className="mt-5 space-y-4">
                {currentGrammar.exercises.map((ex, idx) => {
                  const selected = grammarAnswers[ex.id];
                  const isCorrect = selected === ex.correctIndex;
                  return (
                    <div key={ex.id} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        <span className="mr-1.5 font-mono text-xs text-[#EA580C]">Câu {idx + 1}.</span>
                        {ex.prompt}
                      </p>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {ex.options.map((opt, optIdx) => {
                          const letter = ['A', 'B', 'C', 'D'][optIdx];
                          const isSelected = selected === optIdx;
                          const isAnswer = optIdx === ex.correctIndex;
                          let styleClass =
                            'border-[#E8DCCB] bg-white text-[#1C1917] hover:border-[#EA580C]';

                          if (isGrammarSubmitted) {
                            if (isAnswer) {
                              styleClass = 'border-[#16A34A] bg-[#F0FDF4] font-semibold text-[#15803D]';
                            } else if (isSelected && !isAnswer) {
                              styleClass = 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]';
                            }
                          } else if (isSelected) {
                            styleClass = 'border-[#EA580C] bg-[#FEF7EA] font-semibold text-[#1C1917]';
                          }

                          return (
                            <button
                              key={letter}
                              type="button"
                              disabled={isGrammarSubmitted}
                              onClick={() => handleSelectGrammarOpt(ex.id, optIdx)}
                              className={`flex min-h-[40px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${styleClass}`}
                            >
                              <span>
                                <strong className="mr-1.5 font-mono">{letter}.</strong>
                                {opt}
                              </span>
                              {isGrammarSubmitted && isAnswer && (
                                <CircleCheck className="h-4 w-4 shrink-0 text-[#16A34A]" />
                              )}
                              {isGrammarSubmitted && isSelected && !isAnswer && (
                                <CircleX className="h-4 w-4 shrink-0 text-[#DC2626]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {isGrammarSubmitted && (
                        <p
                          className={`mt-3 rounded-lg p-2.5 text-xs ${
                            isCorrect ? 'bg-[#F0FDF4] text-[#166534]' : 'bg-[#FFFBEB] text-[#78350F]'
                          }`}
                        >
                          <strong>Giải thích:</strong> {ex.explanationVi}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </main>
        </div>
      )}

      {activeSubTab === 'vocabulary' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {vocabTopics.map((topic) => {
              const selected = topic.id === currentVocab.id;
              const record = completedVocabIds[topic.id];
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setSelectedVocabId(topic.id)}
                  className={`flex items-start justify-between gap-2 rounded-2xl border p-4 text-left transition-colors ${
                    selected
                      ? 'border-[#EA580C] bg-[#FEF7EA]'
                      : 'border-[#E8DCCB] bg-white hover:border-[#F59E0B]'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">{topic.titleEn}</p>
                    <p className="mt-1 font-display text-base font-bold text-[#1C1917]">{topic.titleVi}</p>
                  </div>
                  {record && (
                    <span className="font-mono text-xs font-bold text-[#16A34A] tabular-nums">
                      {record.score}/{record.total}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#EA580C]" />
              <h2 className="font-display text-2xl font-bold text-[#1C1917]">
                Bảng nâng cấp từ vựng B1 · B2 — {currentVocab.titleVi}
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#57534E]">{currentVocab.descriptionVi}</p>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8DCCB] bg-[#FEF7EA]/70 text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    <th className="p-3">Ý diễn đạt</th>
                    <th className="p-3">Cấp độ B1</th>
                    <th className="p-3">Cấp độ B2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4ECE1]">
                  {currentVocab.levelTable.map((row) => (
                    <tr key={row.conceptVi} className="align-top">
                      <td className="p-3 font-semibold text-[#1C1917]">{row.conceptVi}</td>
                      <td className="p-3">
                        <p className="font-bold text-[#B45309]">{row.b1.word}</p>
                        {row.b1.phonetic && (
                          <p className="font-mono text-[11px] text-[#78716C]">{row.b1.phonetic}</p>
                        )}
                        <p className="mt-1 text-xs text-[#57534E]">{row.b1.example}</p>
                      </td>
                      <td className="p-3">
                        <p className="font-bold text-[#EA580C]">{row.b2.word}</p>
                        {row.b2.phonetic && (
                          <p className="font-mono text-[11px] text-[#78716C]">{row.b2.phonetic}</p>
                        )}
                        <p className="mt-1 text-xs text-[#57534E]">{row.b2.example}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6">
            <h3 className="font-display text-xl font-bold text-[#1C1917]">
              Collocations dễ nhớ, ăn điểm cao trong VSTEP
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {currentVocab.collocations.map((col) => (
                <div key={col.phrase} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-base font-bold text-[#EA580C]">{col.phrase}</p>
                    <span className="font-mono text-xs font-bold text-[#B45309]">{col.level}</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#1C1917]">{col.meaningVi}</p>
                  <p className="mt-1.5 text-xs italic text-[#57534E]">“{col.example}”</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8DCCB] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4ECE1] pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#1C1917]">
                  Bài tập ứng dụng: Tìm từ · Nối từ · Nối câu
                </h3>
                <p className="text-xs text-[#78716C]">
                  Hoàn thành cả 3 dạng bài tập để hệ thống chấm tự động và giải thích từng câu.
                </p>
              </div>
              {isVocabSubmitted ? (
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold text-[#16A34A] tabular-nums">
                    Tổng điểm: {vocabScore}/{vocabTotal}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetVocab}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E8DCCB] px-3 py-1.5 text-xs font-semibold text-[#1C1917]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Làm lại</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitVocab}
                  className="min-h-[42px] rounded-xl bg-[#EA580C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                >
                  Nộp bài &amp; Chấm tự động
                </button>
              )}
            </div>

            <div className="mt-6">
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#B45309]">
                Dạng 1 · Tìm từ phù hợp ngữ cảnh
              </h4>
              <div className="mt-3 space-y-4">
                {currentVocab.exercises.findWord.map((ex, idx) => {
                  const selected = findWordAnswers[ex.id];
                  const isCorrect = selected === ex.correctIndex;
                  return (
                    <div key={ex.id} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                      <p className="text-xs font-medium text-[#78716C]">
                        Gợi ý {idx + 1}: {ex.clueVi}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#1C1917]">{ex.sentenceWithBlank}</p>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {ex.options.map((opt, optIdx) => {
                          const isSelected = selected === optIdx;
                          const isAnswer = optIdx === ex.correctIndex;
                          let styleClass =
                            'border-[#E8DCCB] bg-white text-[#1C1917] hover:border-[#EA580C]';

                          if (isVocabSubmitted) {
                            if (isAnswer) {
                              styleClass = 'border-[#16A34A] bg-[#F0FDF4] font-semibold text-[#15803D]';
                            } else if (isSelected && !isAnswer) {
                              styleClass = 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]';
                            }
                          } else if (isSelected) {
                            styleClass = 'border-[#EA580C] bg-[#FEF7EA] font-semibold text-[#1C1917]';
                          }

                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={isVocabSubmitted}
                              onClick={() =>
                                setFindWordAnswers((prev) => ({ ...prev, [ex.id]: optIdx }))
                              }
                              className={`min-h-[40px] rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${styleClass}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {isVocabSubmitted && (
                        <p
                          className={`mt-3 rounded-lg p-2.5 text-xs ${
                            isCorrect ? 'bg-[#F0FDF4] text-[#166534]' : 'bg-[#FFFBEB] text-[#78350F]'
                          }`}
                        >
                          <strong>Đáp án: {ex.options[ex.correctIndex]}.</strong> {ex.explanationVi}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8">
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#B45309]">
                Dạng 2 · Nối từ &amp; Collocation với nghĩa tiếng Việt
              </h4>
              <div className="mt-3 space-y-3">
                {currentVocab.exercises.matchWord.map((ex) => {
                  const selected = matchWordAnswers[ex.id] || '';
                  const isCorrect = selected === ex.meaningVi;
                  return (
                    <div
                      key={ex.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4 sm:flex-row sm:items-center"
                    >
                      <span className="text-sm font-semibold text-[#1C1917]">{ex.term}</span>
                      <div className="flex flex-col gap-1 sm:w-80">
                        <select
                          disabled={isVocabSubmitted}
                          value={selected}
                          onChange={(e) =>
                            setMatchWordAnswers((prev) => ({ ...prev, [ex.id]: e.target.value }))
                          }
                          className={`h-10 rounded-lg border px-3 text-xs font-medium focus:outline-none ${
                            isVocabSubmitted
                              ? isCorrect
                                ? 'border-[#16A34A] bg-[#F0FDF4] text-[#15803D]'
                                : 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                              : 'border-[#E8DCCB] bg-white text-[#1C1917]'
                          }`}
                        >
                          <option value="">-- Chọn nghĩa tiếng Việt --</option>
                          {matchWordOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        {isVocabSubmitted && !isCorrect && (
                          <span className="text-[11px] font-semibold text-[#15803D]">
                            Đáp án đúng: {ex.meaningVi}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8">
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#B45309]">
                Dạng 3 · Nối câu hoàn chỉnh chuẩn văn phong VSTEP
              </h4>
              <div className="mt-3 space-y-3">
                {currentVocab.exercises.matchSentence.map((ex) => {
                  const selected = matchSentenceAnswers[ex.id] || '';
                  const isCorrect = selected === ex.secondHalf;
                  return (
                    <div key={ex.id} className="rounded-xl border border-[#F4ECE1] bg-[#FFFDF8] p-4">
                      <p className="text-sm font-semibold text-[#1C1917]">{ex.firstHalf}</p>
                      <select
                        disabled={isVocabSubmitted}
                        value={selected}
                        onChange={(e) =>
                          setMatchSentenceAnswers((prev) => ({ ...prev, [ex.id]: e.target.value }))
                        }
                        className={`mt-2.5 h-10 w-full rounded-lg border px-3 text-xs font-medium focus:outline-none ${
                          isVocabSubmitted
                            ? isCorrect
                              ? 'border-[#16A34A] bg-[#F0FDF4] text-[#15803D]'
                              : 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                            : 'border-[#E8DCCB] bg-white text-[#1C1917]'
                        }`}
                      >
                        <option value="">-- Chọn vế câu kết nối phù hợp --</option>
                        {matchSentenceOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {isVocabSubmitted && (
                        <p
                          className={`mt-2.5 rounded-lg p-2.5 text-xs ${
                            isCorrect ? 'bg-[#F0FDF4] text-[#166534]' : 'bg-[#FFFBEB] text-[#78350F]'
                          }`}
                        >
                          <strong>Đáp án đúng:</strong> {ex.secondHalf} — {ex.explanationVi}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
