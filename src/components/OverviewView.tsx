import { useState, type ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Target,
} from 'lucide-react';
import type { NavTab, ProgressMetrics, UserProgress } from '../types';
import { grammarTopics, speakingTopics, vocabTopics, writingTask2Topics } from '../data';
import { getCefrLabel } from '../utils/vstep';

interface OverviewViewProps {
  onNavigate: (tab: NavTab) => void;
  progress: UserProgress;
  metrics: ProgressMetrics;
}

interface ModuleCardConfig {
  id: NavTab;
  title: string;
  subtitle: string;
  metaText: string;
  imageSrc: string;
  imageAlt: string;
  icon: ReactNode;
  scoreText: string;
  completionText: string;
}

export function OverviewView({ onNavigate, progress, metrics }: OverviewViewProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const markImgError = (key: string) => setImgErrors((prev) => ({ ...prev, [key]: true }));

  const moduleCards: ModuleCardConfig[] = [
    {
      id: 'speaking',
      title: 'Speaking',
      subtitle:
        'Luyện đủ 3 phần: Part 1 (6 câu / 2 chủ đề), Part 2 (1 phút nghĩ · 3 phút nói) và Part 3 (Mindmap + 3 câu mở rộng). Ghi âm và chấm AI 4 tiêu chí.',
      metaText: `${speakingTopics.length} bộ đề · 11 chủ đề chính & 5 đề gần nhất`,
      imageSrc: '/src/assets/images/module_speaking_studio_1796028815227.jpg',
      imageAlt: 'Phòng luyện nói VSTEP Speaking với micro và đồng hồ',
      icon: <Mic className="h-4 w-4 text-[#EA580C]" />,
      scoreText: metrics.speakingAvg !== null ? `${metrics.speakingAvg.toFixed(1)} / 10` : 'Chưa chấm',
      completionText: `Đã xem ${progress.studiedSpeakingTopicIds.length}/${speakingTopics.length} bộ đề`,
    },
    {
      id: 'writing',
      title: 'Writing',
      subtitle:
        'Thực hành Task 1 viết thư (20 phút · 120+ từ) và trọn bộ 30 đề luận Task 2 (40 phút · 250+ từ) kèm dàn ý, bài mẫu B1–B2 và chấm AI.',
      metaText: `8 đề Task 1 · ${writingTask2Topics.length} đề luận Task 2`,
      imageSrc: '/src/assets/images/module_writing_desk_1796028815546.jpg',
      imageAlt: 'Bàn luyện viết luận VSTEP Writing B1-B2',
      icon: <PenTool className="h-4 w-4 text-[#EA580C]" />,
      scoreText: metrics.writingAvg !== null ? `${metrics.writingAvg.toFixed(1)} / 10` : 'Chưa chấm',
      completionText: `Đã xem ${progress.studiedWritingTopicIds.length}/${writingTask2Topics.length} đề luận`,
    },
    {
      id: 'reading',
      title: 'Reading',
      subtitle:
        '4 bài đọc học thuật tăng dần từ B1 đến B2+, bao phủ đủ 8 dạng câu hỏi chính thức trong 60 phút với quy đổi điểm thang 10 làm tròn 0.5.',
      metaText: '4 bài đọc · 40 câu · 60 phút',
      imageSrc: '/src/assets/images/module_reading_library_1796028816488.jpg',
      imageAlt: 'Không gian đọc hiểu học thuật VSTEP Reading',
      icon: <BookOpen className="h-4 w-4 text-[#EA580C]" />,
      scoreText:
        metrics.readingBestOrLatest !== null ? `${metrics.readingBestOrLatest.toFixed(1)} / 10` : 'Chưa thi',
      completionText: `${progress.readingAttempts.length} lượt làm bài`,
    },
    {
      id: 'listening',
      title: 'Listening',
      subtitle:
        'Nghe đủ 3 phần: Part 1 thông báo ngắn (8 câu), Part 2 hội thoại 2 người (12 câu), Part 3 bài giảng dài (15 câu) với giọng đọc AI tự nhiên.',
      metaText: '3 phần · 35 câu · 40 phút',
      imageSrc: '/src/assets/images/module_listening_audio_1796028816990.jpg',
      imageAlt: 'Thiết bị luyện nghe VSTEP Listening chuẩn 35 câu',
      icon: <Headphones className="h-4 w-4 text-[#EA580C]" />,
      scoreText:
        metrics.listeningBestOrLatest !== null ? `${metrics.listeningBestOrLatest.toFixed(1)} / 10` : 'Chưa thi',
      completionText: `${progress.listeningAttempts.length} lượt làm bài`,
    },
    {
      id: 'grammar-vocab',
      title: 'Grammar and Vocabulary',
      subtitle:
        '10 chuyên đề ngữ pháp trọng tâm ứng dụng thẳng vào Speaking & Writing, cùng bảng nâng cấp từ vựng B1–B2, collocations và bài tập chấm tự động.',
      metaText: `${grammarTopics.length} chuyên đề ngữ pháp · ${vocabTopics.length} chủ đề từ vựng`,
      imageSrc: '/src/assets/images/module_grammar_vocab_1796028817118.jpg',
      imageAlt: 'Sổ tay Grammar and Vocabulary VSTEP B1-B2',
      icon: <Layers className="h-4 w-4 text-[#EA580C]" />,
      scoreText:
        metrics.grammarCompletedCount + metrics.vocabCompletedCount > 0
          ? `${Math.round(
              ((metrics.grammarCompletedCount + metrics.vocabCompletedCount) /
                (grammarTopics.length + vocabTopics.length)) *
                100
            )}%`
          : 'Mới bắt đầu',
      completionText: `Ngữ pháp ${metrics.grammarCompletedCount}/${grammarTopics.length} · Từ vựng ${metrics.vocabCompletedCount}/${vocabTopics.length}`,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="overflow-hidden rounded-3xl border border-[#E8DCCB] bg-white shadow-sm">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="p-6 sm:p-10 lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
              Lộ trình luyện thi chuẩn Bộ GD&amp;ĐT · Bậc 3 – 4 (B1 – B2)
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1C1917] sm:text-4xl lg:text-[42px] lg:leading-[1.15] text-balance">
              Chinh phục chứng chỉ VSTEP B1, B2 theo chuẩn đề thi thật
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#57534E]">
              Tích hợp đầy đủ 5 học phần chuyên sâu từ bộ đề Speaking 11 chủ đề &amp; 5 đề thi gần nhất, 30 đề luận
              Writing có bài mẫu B1–B2, đến hệ thống Reading 60 phút, Listening 40 phút và Grammar and Vocabulary chấm
              điểm tự động.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('speaking')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#C2410C]"
              >
                <Mic className="h-4 w-4" />
                <span>Luyện Speaking AI ngay</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('writing')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E8DCCB] bg-[#FFFDF8] px-5 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors duration-150 hover:border-[#EA580C] hover:text-[#EA580C]"
              >
                <PenTool className="h-4 w-4" />
                <span>Xem 30 đề Writing &amp; Chấm bài</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-sm font-semibold text-[#B45309] hover:text-[#EA580C]"
              >
                <span>Theo dõi tiến độ</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="h-64 w-full bg-[#FEF7EA] lg:col-span-5 lg:h-full lg:min-h-[340px]">
            {imgErrors.hero ? (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#FDE68A] to-[#F59E0B] p-8 text-[#78350F]">
                <Target className="h-14 w-14 opacity-80" />
              </div>
            ) : (
              <img
                src="/src/assets/images/hero_vstep_academy_1796028815637.jpg"
                alt="Không gian học tập VSTEP NOVA ấm áp"
                referrerPolicy="no-referrer"
                onError={() => markImgError('hero')}
                className="h-full w-full object-cover"
              />
            )}
          </div>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#E8DCCB] bg-[#FEF7EA]/70 p-5 sm:grid-cols-3">
        <div className="flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
            Điểm VSTEP ước tính hiện tại
          </span>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-bold text-[#EA580C] tabular-nums">
              {metrics.estimatedOverallBand === null ? '—' : metrics.estimatedOverallBand.toFixed(1)}
            </span>
            <span className="text-sm font-semibold text-[#57534E]">
              {metrics.estimatedCefr ? getCefrLabel(metrics.estimatedCefr) : 'Chưa có bài chấm'}
            </span>
          </div>
        </div>

        <div className="border-t border-[#E8DCCB] pt-3 sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">Chuẩn B1 · Bậc 3</span>
          <p className="mt-1 font-display text-xl font-bold text-[#1C1917] tabular-nums">
            4.0 – 5.5 <span className="text-sm font-normal text-[#57534E]">/ 10 điểm</span>
          </p>
          <p className="mt-0.5 text-xs text-[#78716C]">Giao tiếp nền tảng, cấu trúc rõ ý</p>
        </div>

        <div className="border-t border-[#E8DCCB] pt-3 sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">Chuẩn B2 · Bậc 4</span>
          <p className="mt-1 font-display text-xl font-bold text-[#1C1917] tabular-nums">
            6.0 – 8.0 <span className="text-sm font-normal text-[#57534E]">/ 10 điểm</span>
          </p>
          <p className="mt-0.5 text-xs text-[#78716C]">Lập luận mạch lạc, collocations tự nhiên</p>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#1C1917]">
              5 Học phần Luyện thi Toàn diện
            </h2>
            <p className="mt-1 text-sm text-[#57534E]">
              Chọn kỹ năng bạn muốn rèn luyện — mọi kết quả đều tự động lưu vào hồ sơ tiến độ cá nhân.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {moduleCards.map((card) => (
            <div
              key={card.id}
              onClick={() => onNavigate(card.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onNavigate(card.id);
                }
              }}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E8DCCB] bg-white transition-all duration-150 hover:-translate-y-0.5 hover:border-[#F59E0B] hover:shadow-md"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FEF7EA]">
                {imgErrors[card.id] ? (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A]">
                    {card.icon}
                  </div>
                ) : (
                  <img
                    src={card.imageSrc}
                    alt={card.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => markImgError(card.id)}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {card.icon}
                    <h3 className="font-display text-xl font-bold text-[#1C1917]">{card.title}</h3>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#EA580C] tabular-nums">{card.scoreText}</span>
                </div>

                <p className="mt-1.5 text-xs font-medium text-[#B45309]">{card.metaText}</p>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#57534E]">{card.subtitle}</p>

                <div className="mt-5 flex items-center justify-between border-t border-[#F4ECE1] pt-3.5 text-xs font-medium text-[#78716C]">
                  <span>{card.completionText}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#EA580C] transition-transform group-hover:translate-x-0.5">
                    Bắt đầu <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
