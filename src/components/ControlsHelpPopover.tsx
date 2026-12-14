import React, { useEffect, useRef } from 'react';
import { HelpCircle, Keyboard, Smartphone, X } from 'lucide-react';
import type { AppLanguage } from '../types/campus';

interface ControlsHelpPopoverProps {
  lang: AppLanguage;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export const ControlsHelpPopover: React.FC<ControlsHelpPopoverProps> = ({
  lang,
  open,
  onToggle,
  onClose,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const isRu = lang === 'ru';

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const items: Array<{ keys: string; ru: string; tj: string }> = [
    {
      keys: 'WASD / Джойстик',
      ru: 'Движение в Прогулке и Дроне',
      tj: 'Ҳаракат дар Сайругашт ва Дрон',
    },
    {
      keys: 'E',
      ru: 'Открыть дверь, вызвать лифт, терминал',
      tj: 'Кушодани дар, даъвати лифт, терминал',
    },
    {
      keys: 'F',
      ru: 'Режим прогулки · Space прыжок',
      tj: 'Сайругашт · Space ҷаҳиш',
    },
    {
      keys: 'C',
      ru: 'Переключить вид (1P / 3P)',
      tj: 'Тағйири намуд (1P / 3P)',
    },
    {
      keys: 'V',
      ru: 'Полёт FPV-дрона · Space/C высота',
      tj: 'Парвози дрон · Space/C баландӣ',
    },
    {
      keys: 'X',
      ru: 'Голографический 3D-скан этажей',
      tj: 'Сканкунии 3D-ошёнаҳо (X-Ray)',
    },
    {
      keys: 'H',
      ru: 'Скрыть / показать нижнюю панель',
      tj: 'Пинҳон / нишон додани панел',
    },
  ];

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={onToggle}
        title={isRu ? 'Управление и горячие клавиши' : 'Роҳнамои идоракунӣ'}
        aria-label={isRu ? 'Управление и горячие клавиши' : 'Роҳнамои идоракунӣ'}
        aria-expanded={open}
        className={`inline-flex items-center justify-center p-1.5 rounded-md border transition-colors cursor-pointer ${
          open
            ? 'bg-amber-500 border-amber-400 text-slate-950'
            : 'bg-slate-900/90 border-white/15 text-slate-200 hover:bg-slate-800 hover:text-white'
        }`}
      >
        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
      </button>

      {open && (
        <div className="fixed sm:absolute top-14 sm:top-full right-3 sm:right-0 sm:mt-2 w-[min(310px,calc(100vw-1.5rem))] rounded-lg border border-white/15 bg-[rgba(11,18,34,0.97)] p-3.5 shadow-2xl z-50 text-xs text-slate-200 space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <Keyboard className="w-3.5 h-3.5 text-amber-400" />
              <span>{isRu ? 'Быстрое управление' : 'Идоракунии фаврӣ'}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
              aria-label={isRu ? 'Закрыть' : 'Пӯшидан'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <ul className="space-y-1.5">
            {items.map((row) => (
              <li
                key={row.keys}
                className="flex items-center justify-between gap-2 text-[11px]"
              >
                <span className="font-mono-tabular font-semibold text-amber-300 shrink-0">
                  {row.keys}
                </span>
                <span className="text-slate-300 text-right leading-snug">
                  {isRu ? row.ru : row.tj}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-2 border-t border-white/10 flex items-start gap-1.5 text-[10.5px] text-slate-400 leading-snug">
            <Smartphone className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
            <span>
              {isRu
                ? 'На телефоне: в режимах Прогулка и Дрон появляются экранные джойстики и кнопка прыжка.'
                : 'Дар телефон: дар режимҳои Сайругашт ва Дрон ҷойстикҳои экранӣ пайдо мешаванд.'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
