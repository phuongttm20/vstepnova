import { useState } from 'react';
import { ChartColumn, Menu, X } from 'lucide-react';
import type { NavTab } from '../types';

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'speaking', label: 'Speaking' },
  { id: 'writing', label: 'Writing' },
  { id: 'reading', label: 'Reading' },
  { id: 'listening', label: 'Listening' },
  { id: 'grammar-vocab', label: 'Grammar and Vocabulary' },
];

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  estimatedBand: number | null;
}

export function Header({ activeTab, onSelectTab, estimatedBand }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DCCB] bg-[#FFFDF8]/95 backdrop-blur-md">
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="vstep-gold-logo" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0.2126 0.7152 0.0722 0 0
                      0.2126 0.7152 0.0722 0 0
                      0.2126 0.7152 0.0722 0 0
                      0      0      0      1 0"
              result="gray"
            />
            <feComponentTransfer in="gray">
              <feFuncR type="table" tableValues="0.86 0.88 0.90 0.93 0.96 0.99 1.00 1.00 1.00 1.00 1.00" />
              <feFuncG type="table" tableValues="0.54 0.58 0.62 0.68 0.74 0.80 0.84 0.88 0.92 0.95 1.00" />
              <feFuncB type="table" tableValues="0.02 0.04 0.06 0.08 0.12 0.16 0.22 0.30 0.44 0.68 1.00" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex shrink-0 items-center gap-2.5 text-left transition-opacity hover:opacity-90"
        >
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden">
            <img
              src="/assets/aistudio/image_e22e94db.png"
              alt="Logo VSTEP NOVA"
              className="h-full w-full scale-[1.35] object-contain mix-blend-multiply drop-shadow-[0_1px_4px_rgba(245,158,11,0.38)]"
              style={{ filter: 'url(#vstep-gold-logo) brightness(1.06) saturate(1.25)' }}
            />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-[#1C1917] whitespace-nowrap">
              VSTEP NOVA
            </span>
            <span className="mt-1 text-[11px] font-normal italic tracking-wide text-[#A8A29E] whitespace-nowrap">
              Unlock your English Potential
            </span>
          </span>
        </button>

        <nav className="hidden lg:flex items-center gap-6" aria-label="Module chính">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive ? 'text-[#EA580C]' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-[#EA580C]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('progress')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
              activeTab === 'progress'
                ? 'bg-[#C2410C] text-white shadow-sm'
                : 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
            }`}
          >
            <ChartColumn className="h-4 w-4 shrink-0" />
            <span>Tiến độ học tập</span>
            {estimatedBand !== null && (
              <span className="ml-0.5 border-l border-white/30 pl-2 font-mono text-xs tabular-nums">
                {estimatedBand.toFixed(1)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8DCCB] text-[#1C1917] lg:hidden"
            aria-label="Mở menu điều hướng"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E8DCCB] bg-[#FFFDF8] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className={`min-h-[40px] rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                activeTab === 'overview'
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'text-[#57534E] hover:bg-[#F4ECE1]'
              }`}
            >
              Tổng quan lộ trình
            </button>
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`min-h-[40px] rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                    isActive
                      ? 'bg-[#FEF3C7] text-[#B45309]'
                      : 'text-[#57534E] hover:bg-[#F4ECE1]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
