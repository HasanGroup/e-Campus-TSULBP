import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  DoorOpen,
  Eye,
  Film,
  Layers,
  Move,
  Zap,
} from 'lucide-react';
import type {
  ActiveInteractPrompt,
  AppLanguage,
  ElevatorHudState,
  NavigationMode,
  VirtualInputState,
  WalkPerspective,
} from '../types/campus';

interface VirtualTouchControlsProps {
  lang: AppLanguage;
  navigationMode: NavigationMode;
  walkPerspective: WalkPerspective;
  interactPrompt: ActiveInteractPrompt | null;
  liveElevatorState: ElevatorHudState | null;
  virtualInputRef: React.MutableRefObject<VirtualInputState>;
  onToggleWalkPerspective: () => void;
  onTriggerInteract: () => void;
  onOpenElevator: () => void;
  onOpenPhotoMode: () => void;
  onStartTrailerStories: () => void;
}

function triggerHaptic(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }
  } catch {
    // Ignore unsupported vibration
  }
}

export const VirtualTouchControls: React.FC<VirtualTouchControlsProps> = ({
  lang,
  navigationMode,
  walkPerspective,
  interactPrompt,
  liveElevatorState,
  virtualInputRef,
  onToggleWalkPerspective,
  onTriggerInteract,
  onOpenElevator,
  onOpenPhotoMode,
  onStartTrailerStories,
}) => {
  const isRu = lang === 'ru';
  const isEn = lang === 'en';
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [sprintActive, setSprintActive] = useState(false);

  const movePointerIdRef = useRef<number | null>(null);
  const moveCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  if (navigationMode !== 'walk' && navigationMode !== 'drone') {
    return null;
  }

  const MAX_RADIUS = 38;

  const updateMoveStick = (clientX: number, clientY: number) => {
    const dx = clientX - moveCenterRef.current.x;
    const dy = clientY - moveCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0.5 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 0.5 ? Math.sin(angle) * clampedDist : 0;

    setKnobOffset({ x: ox, y: oy });
    virtualInputRef.current.moveX = ox / MAX_RADIUS;
    virtualInputRef.current.moveY = -oy / MAX_RADIUS;
  };

  const resetMoveStick = () => {
    movePointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    virtualInputRef.current.moveX = 0;
    virtualInputRef.current.moveY = 0;
  };

  return (
    <div
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      className="pointer-events-none fixed inset-x-0 bottom-16 sm:bottom-28 z-20 px-3 sm:px-4 flex items-end justify-between select-none"
    >
      {/* Left Thumb Analog Movement Joystick */}
      <div
        role="application"
        aria-label={isRu ? 'Джойстик движения' : isEn ? 'Move joystick' : 'Ҷойстики ҳаракат'}
        onPointerDown={(e) => {
          e.stopPropagation();
          triggerHaptic();
          e.currentTarget.setPointerCapture(e.pointerId);
          movePointerIdRef.current = e.pointerId;
          const rect = e.currentTarget.getBoundingClientRect();
          moveCenterRef.current = {
            x: rect.left + rect.width * 0.5,
            y: rect.top + rect.height * 0.5,
          };
          updateMoveStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (movePointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateMoveStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (movePointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetMoveStick();
        }}
        onPointerCancel={(e) => {
          if (movePointerIdRef.current !== e.pointerId) return;
          resetMoveStick();
        }}
        style={{ touchAction: 'none' }}
        className="pointer-events-auto relative w-28 h-28 rounded-full border border-white/25 bg-[rgba(11,18,34,0.72)] shadow-2xl flex items-center justify-center shrink-0"
      >
        <div className="w-16 h-16 rounded-full border border-dashed border-white/15 pointer-events-none" />
        <div
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
          className="absolute w-11 h-11 rounded-full bg-amber-500/95 border-2 border-amber-200 shadow-lg flex items-center justify-center pointer-events-none"
        >
          <Move className="w-4 h-4 text-slate-950" />
        </div>
      </div>

      {/* Center Contextual Thumb Action Buttons (Enter / Open / Elevator) */}
      <div className="pointer-events-auto flex flex-col items-center gap-2 mx-2">
        {navigationMode === 'walk' && interactPrompt && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerHaptic();
              onTriggerInteract();
            }}
            style={{ touchAction: 'none' }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-500 active:bg-amber-400 border border-amber-200 text-slate-950 font-bold text-xs shadow-2xl flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <DoorOpen className="w-4 h-4 shrink-0" />
            <span>
              {isRu ? 'Войти / Открыть' : isEn ? 'Open / Enter' : 'Ворид / Кушодан'}
            </span>
          </button>
        )}

        {navigationMode === 'walk' && liveElevatorState && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerHaptic();
              onOpenElevator();
            }}
            style={{ touchAction: 'none' }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-sky-500 active:bg-sky-400 border border-sky-200 text-slate-950 font-bold text-xs shadow-2xl flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>
              {isRu
                ? `Лифт (${liveElevatorState.currentFloor} эт.)`
                : isEn
                  ? `Elevator (F${liveElevatorState.currentFloor})`
                  : `Лифт (${liveElevatorState.currentFloor})`}
            </span>
          </button>
        )}
      </div>

      {/* Right Thumb Utility Pills + Look Zone */}
      <div className="pointer-events-auto flex items-end gap-2 shrink-0">
        {/* Compact Quick Thumb Action Column */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            {navigationMode === 'walk' && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerHaptic();
                  onToggleWalkPerspective();
                }}
                style={{ touchAction: 'none' }}
                className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl border border-sky-400/45 bg-[rgba(11,18,34,0.88)] active:bg-sky-500 active:text-slate-950 text-sky-200 text-[11px] font-bold flex items-center justify-center gap-1 shadow-lg cursor-pointer whitespace-nowrap"
                aria-label={isRu ? 'Вид 1P / 3P' : 'Toggle 1P / 3P'}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>{walkPerspective === 'first' ? '1P / 3P · 1P' : '1P / 3P · 3P'}</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                triggerHaptic();
                onOpenPhotoMode();
              }}
              style={{ touchAction: 'none' }}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-white/20 bg-[rgba(11,18,34,0.88)] active:bg-white/20 text-slate-100 flex items-center justify-center shadow-lg cursor-pointer"
              aria-label={isRu ? 'Фото' : isEn ? 'Photo' : 'Акс'}
              title={isRu ? 'Фото' : isEn ? 'Photo' : 'Акс'}
            >
              <Camera className="w-4 h-4" />
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                triggerHaptic();
                onStartTrailerStories();
              }}
              style={{ touchAction: 'none' }}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-rose-400/45 bg-[rgba(11,18,34,0.88)] active:bg-rose-500 text-rose-300 flex items-center justify-center shadow-lg cursor-pointer"
              aria-label={isRu ? 'Трейлер 9:16' : 'Trailer 9:16'}
              title={isRu ? 'Трейлер 9:16' : 'Trailer 9:16'}
            >
              <Film className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                triggerHaptic();
                const next = !sprintActive;
                setSprintActive(next);
                virtualInputRef.current.sprint = next;
              }}
              style={{ touchAction: 'none' }}
              className={`min-w-[44px] min-h-[44px] px-2.5 rounded-xl border flex items-center justify-center gap-1 text-[11px] font-bold shadow-lg transition-colors cursor-pointer whitespace-nowrap ${
                sprintActive
                  ? 'bg-amber-500 border-amber-200 text-slate-950'
                  : 'bg-[rgba(11,18,34,0.88)] border-white/20 text-slate-200'
              }`}
              aria-label={isRu ? 'Бег' : isEn ? 'Sprint' : 'Давидан'}
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>{isRu ? 'Бег' : isEn ? 'Run' : 'Дав'}</span>
            </button>

            {navigationMode === 'walk' ? (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerHaptic();
                  virtualInputRef.current.jumpQueue += 1;
                }}
                style={{ touchAction: 'none' }}
                className="min-w-[48px] min-h-[48px] rounded-full border border-emerald-400/55 bg-[rgba(11,18,34,0.9)] active:bg-emerald-500 active:text-slate-950 text-emerald-300 flex items-center justify-center shadow-xl cursor-pointer"
                aria-label={isRu ? 'Прыжок' : isEn ? 'Jump' : 'Ҷаҳиш'}
              >
                <ArrowUp className="w-5 h-5" />
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    triggerHaptic();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    virtualInputRef.current.vertical = 1;
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    virtualInputRef.current.vertical = 0;
                  }}
                  onPointerCancel={() => {
                    virtualInputRef.current.vertical = 0;
                  }}
                  style={{ touchAction: 'none' }}
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-sky-400/50 bg-[rgba(11,18,34,0.88)] active:bg-sky-400 active:text-slate-950 text-sky-300 flex items-center justify-center shadow-lg cursor-pointer"
                  aria-label={isRu ? 'Вверх' : 'Ба боло'}
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    triggerHaptic();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    virtualInputRef.current.vertical = -1;
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    virtualInputRef.current.vertical = 0;
                  }}
                  onPointerCancel={() => {
                    virtualInputRef.current.vertical = 0;
                  }}
                  style={{ touchAction: 'none' }}
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-sky-400/50 bg-[rgba(11,18,34,0.88)] active:bg-sky-400 active:text-slate-950 text-sky-300 flex items-center justify-center shadow-lg cursor-pointer"
                  aria-label={isRu ? 'Вниз' : 'Ба поён'}
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Thumb Drag-to-Look Zone */}
        <div
          role="application"
          aria-label={isRu ? 'Зона поворота камеры' : 'Майдони гардиши камера'}
          onPointerDown={(e) => {
            e.stopPropagation();
            triggerHaptic();
            e.currentTarget.setPointerCapture(e.pointerId);
            lookPointerIdRef.current = e.pointerId;
            lookLastRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (lookPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            const dx = e.clientX - lookLastRef.current.x;
            const dy = e.clientY - lookLastRef.current.y;
            lookLastRef.current = { x: e.clientX, y: e.clientY };
            virtualInputRef.current.lookDx += dx;
            virtualInputRef.current.lookDy += dy;
          }}
          onPointerUp={(e) => {
            if (lookPointerIdRef.current === e.pointerId) {
              lookPointerIdRef.current = null;
            }
          }}
          onPointerCancel={() => {
            lookPointerIdRef.current = null;
          }}
          style={{ touchAction: 'none' }}
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-white/25 bg-[rgba(11,18,34,0.68)] shadow-2xl flex flex-col items-center justify-center text-center px-2"
        >
          <span className="text-[10.5px] font-semibold text-slate-200 leading-tight pointer-events-none">
            {isRu ? 'Обзор' : isEn ? 'Look' : 'Нигоҳ'}
          </span>
          <span className="text-[9px] text-slate-400 mt-0.5 pointer-events-none">
            {isRu ? 'Вращать' : isEn ? 'Swipe' : 'Гардондан'}
          </span>
        </div>
      </div>
    </div>
  );
};
