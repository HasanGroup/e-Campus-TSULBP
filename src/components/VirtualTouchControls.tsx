import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Move, Zap } from 'lucide-react';
import type {
  AppLanguage,
  NavigationMode,
  VirtualInputState,
} from '../types/campus';

interface VirtualTouchControlsProps {
  lang: AppLanguage;
  navigationMode: NavigationMode;
  virtualInputRef: React.MutableRefObject<VirtualInputState>;
}

export const VirtualTouchControls: React.FC<VirtualTouchControlsProps> = ({
  lang,
  navigationMode,
  virtualInputRef,
}) => {
  const isRu = lang === 'ru';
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
    // Screen Y down is negative forward
    virtualInputRef.current.moveY = -oy / MAX_RADIUS;
  };

  const resetMoveStick = () => {
    movePointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    virtualInputRef.current.moveX = 0;
    virtualInputRef.current.moveY = 0;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 sm:bottom-28 z-20 px-4 flex items-end justify-between select-none">
      {/* Left Thumb Analog Movement Joystick */}
      <div
        role="application"
        aria-label={isRu ? 'Джойстик движения' : 'Ҷойстики ҳаракат'}
        onPointerDown={(e) => {
          e.stopPropagation();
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
        className="pointer-events-auto relative w-28 h-28 rounded-full border border-white/25 bg-[rgba(11,18,34,0.72)] shadow-2xl flex items-center justify-center"
      >
        <div className="w-16 h-16 rounded-full border border-dashed border-white/15 pointer-events-none" />
        <div
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
          className="absolute w-11 h-11 rounded-full bg-amber-500/90 border-2 border-amber-200 shadow-lg flex items-center justify-center pointer-events-none"
        >
          <Move className="w-4 h-4 text-slate-950" />
        </div>
      </div>

      {/* Right Thumb Look Pad + Action Buttons */}
      <div className="pointer-events-auto flex items-end gap-2.5">
        {/* Action Column: Jump / Altitude + Sprint */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              const next = !sprintActive;
              setSprintActive(next);
              virtualInputRef.current.sprint = next;
            }}
            style={{ touchAction: 'none' }}
            className={`w-11 h-11 rounded-full border flex items-center justify-center shadow-lg transition-colors cursor-pointer ${
              sprintActive
                ? 'bg-amber-500 border-amber-200 text-slate-950'
                : 'bg-[rgba(11,18,34,0.84)] border-white/20 text-slate-200'
            }`}
            aria-label={isRu ? 'Ускорение' : 'Шитоб'}
            title={isRu ? 'Бег / Турбо' : 'Давидан / Турбо'}
          >
            <Zap className="w-4 h-4" />
          </button>

          {navigationMode === 'walk' ? (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                virtualInputRef.current.jumpQueue += 1;
              }}
              style={{ touchAction: 'none' }}
              className="w-12 h-12 rounded-full border border-emerald-400/50 bg-[rgba(11,18,34,0.88)] active:bg-emerald-500 active:text-slate-950 text-emerald-300 flex items-center justify-center shadow-xl cursor-pointer"
              aria-label={isRu ? 'Прыжок' : 'Ҷаҳиш'}
              title={isRu ? 'Прыжок' : 'Ҷаҳиш'}
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          ) : (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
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
                className="w-11 h-11 rounded-full border border-sky-400/50 bg-[rgba(11,18,34,0.88)] active:bg-sky-400 active:text-slate-950 text-sky-300 flex items-center justify-center shadow-lg cursor-pointer"
                aria-label={isRu ? 'Вверх' : 'Ба боло'}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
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
                className="w-11 h-11 rounded-full border border-sky-400/50 bg-[rgba(11,18,34,0.88)] active:bg-sky-400 active:text-slate-950 text-sky-300 flex items-center justify-center shadow-lg cursor-pointer"
                aria-label={isRu ? 'Вниз' : 'Ба поён'}
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Right Thumb Drag-to-Look Zone */}
        <div
          role="application"
          aria-label={isRu ? 'Зона поворота камеры' : 'Майдони гардиши камера'}
          onPointerDown={(e) => {
            e.stopPropagation();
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
          className="w-28 h-28 rounded-full border border-white/25 bg-[rgba(11,18,34,0.68)] shadow-2xl flex flex-col items-center justify-center text-center px-2"
        >
          <span className="text-[10.5px] font-semibold text-slate-200 leading-tight pointer-events-none">
            {isRu ? 'Обзор' : 'Нигоҳ'}
          </span>
          <span className="text-[9px] text-slate-400 mt-0.5 pointer-events-none">
            {isRu ? 'Вращать' : 'Гардондан'}
          </span>
        </div>
      </div>
    </div>
  );
};
