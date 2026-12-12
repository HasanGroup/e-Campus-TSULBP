import React from 'react';
import {
  ArrowDownUp,
  CalendarClock,
  Cpu,
  DoorOpen,
  MessageSquare,
  Printer,
  Rocket,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  ActiveInteractPrompt,
  AppLanguage,
  CampusScheduleStatus,
  ElevatorHudState,
  TerminalInfoModalData,
} from '../types/campus';

interface InteractHudOverlayProps {
  lang: AppLanguage;
  isWalkMode: boolean;
  photoMode: boolean;
  interactPrompt: ActiveInteractPrompt | null;
  elevatorModal: ElevatorHudState | null;
  liveElevatorState: ElevatorHudState | null;
  terminalModal: TerminalInfoModalData | null;
  scheduleStatus: CampusScheduleStatus;
  onTriggerInteract: () => void;
  onSelectElevatorFloor: (buildingId: string, floor: number) => void;
  onCloseElevatorModal: () => void;
  onCloseTerminalModal: () => void;
}

export const InteractHudOverlay: React.FC<InteractHudOverlayProps> = ({
  lang,
  isWalkMode,
  photoMode,
  interactPrompt,
  elevatorModal,
  liveElevatorState,
  terminalModal,
  scheduleStatus,
  onTriggerInteract,
  onSelectElevatorFloor,
  onCloseElevatorModal,
  onCloseTerminalModal,
}) => {
  const isRu = lang === 'ru';

  const activeElev =
    elevatorModal &&
    liveElevatorState &&
    liveElevatorState.buildingId === elevatorModal.buildingId
      ? liveElevatorState
      : elevatorModal;

  const renderPromptIcon = (kind: ActiveInteractPrompt['kind']) => {
    if (kind === 'door') return <DoorOpen className="w-4 h-4 text-amber-300 shrink-0" />;
    if (kind === 'elevator') return <ArrowDownUp className="w-4 h-4 text-sky-300 shrink-0" />;
    if (kind === 'schedule') return <CalendarClock className="w-4 h-4 text-emerald-300 shrink-0" />;
    if (kind === 'printer') return <Printer className="w-4 h-4 text-amber-300 shrink-0" />;
    if (kind === 'ereception') return <MessageSquare className="w-4 h-4 text-sky-300 shrink-0" />;
    if (kind === 'cafeteria') return <UtensilsCrossed className="w-4 h-4 text-amber-300 shrink-0" />;
    if (kind === 'project_expo') return <Rocket className="w-4 h-4 text-emerald-300 shrink-0" />;
    return <Cpu className="w-4 h-4 text-sky-300 shrink-0" />;
  };

  return (
    <>
      {/* Center Crosshair + [E] Prompt in Walk Mode */}
      {isWalkMode && !photoMode && !elevatorModal && !terminalModal && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="relative flex flex-col items-center">
            <div
              className={`w-3.5 h-3.5 rounded-full border transition-transform ${
                interactPrompt
                  ? 'border-sky-300 scale-125 bg-sky-400/20'
                  : 'border-white/55 bg-transparent'
              } flex items-center justify-center`}
            >
              <span
                className={`w-1 h-1 rounded-full ${
                  interactPrompt ? 'bg-sky-300' : 'bg-white/80'
                }`}
              />
            </div>

            {interactPrompt && (
              <button
                type="button"
                onClick={onTriggerInteract}
                className="pointer-events-auto mt-4 flex items-center gap-2 rounded-xl border border-sky-400/40 bg-[rgba(11,18,34,0.92)] px-3 py-2 text-left shadow-2xl hover:border-sky-300 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md bg-sky-500 text-slate-950 font-mono-tabular text-xs font-bold">
                  E
                </span>
                {renderPromptIcon(interactPrompt.kind)}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white whitespace-nowrap">
                    {isRu ? interactPrompt.labelRu : interactPrompt.labelTj}
                  </div>
                  {(interactPrompt.subRu || interactPrompt.subTj) && (
                    <div className="text-[10.5px] text-slate-300 whitespace-nowrap">
                      {isRu ? interactPrompt.subRu : interactPrompt.subTj}
                    </div>
                  )}
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Interactive Elevator Floor Selection Modal */}
      {activeElev && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-xs rounded-2xl border border-sky-400/35 bg-[rgba(11,18,34,0.96)] p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <ArrowDownUp className="w-4 h-4 text-sky-400" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {isRu ? 'Лифт корпуса' : 'Лифти бино'}
                  </h3>
                  <p className="text-[11px] font-mono-tabular text-slate-400">
                    {activeElev.moving
                      ? isRu
                        ? `Движение: ${activeElev.currentFloor} → ${activeElev.targetFloor} эт.`
                        : `Ҳаракат: ${activeElev.currentFloor} → ош. ${activeElev.targetFloor}`
                      : isRu
                        ? `Текущий этаж: ${activeElev.currentFloor}`
                        : `Ошёнаи ҷорӣ: ${activeElev.currentFloor}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseElevatorModal}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-3">
              {Array.from({ length: activeElev.maxFloors }, (_, i) => i + 1).map((fl) => {
                const isCurrent = activeElev.currentFloor === fl && !activeElev.moving;
                const isTarget = activeElev.moving && activeElev.targetFloor === fl;
                return (
                  <button
                    key={fl}
                    type="button"
                    onClick={() => {
                      onSelectElevatorFloor(activeElev.buildingId, fl);
                      onCloseElevatorModal();
                    }}
                    className={`h-11 rounded-xl font-mono-tabular text-sm font-bold border transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : isTarget
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-white/5 border-white/15 text-slate-100 hover:bg-sky-500/25 hover:border-sky-400'
                    }`}
                  >
                    {fl}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Schedule / Computer / 3D Printer Info Modal */}
      {terminalModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[rgba(11,18,34,0.96)] p-4 sm:p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  {isRu ? terminalModal.titleRu : terminalModal.titleTj}
                </h3>
                <p className="text-xs text-sky-300 mt-0.5">
                  {isRu ? terminalModal.subtitleRu : terminalModal.subtitleTj}
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseTerminalModal}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-3 space-y-2.5 text-xs text-slate-200">
              {terminalModal.kind === 'schedule' ? (
                <>
                  <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 border border-white/10">
                    <span className="text-slate-300">
                      {isRu ? 'Сейчас в кампусе:' : 'Ҳозир дар донишгоҳ:'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-emerald-300">
                      {scheduleStatus.formattedTime} · {isRu ? scheduleStatus.labelRu : scheduleStatus.labelTj}
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono-tabular">
                    {[
                      { p: '1-я пара', t: '08:00 – 09:20', s: 'Правоведение / Экономика (ауд. 101, 401)' },
                      { p: '2-я пара', t: '09:35 – 10:55', s: 'IT и программирование (лаб. 402, 2-й к.)' },
                      { p: '3-я пара', t: '11:10 – 12:30', s: 'Международное право / Менеджмент' },
                      { p: '4-я пара', t: '13:30 – 14:50', s: 'Цифровая экономика и стартапы (Технопарк)' },
                    ].map((row) => (
                      <div
                        key={row.p}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 px-3 py-1.5 border border-white/5"
                      >
                        <span className="text-amber-300 shrink-0">{row.t}</span>
                        <span className="text-slate-200 truncate">{row.s}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : terminalModal.kind === 'printer' ? (
                <div className="space-y-2">
                  <p className="leading-relaxed text-slate-300">
                    {isRu
                      ? 'Лаборатория быстрого прототипирования и 3D-печати Технопарка ДДҲБСТ оснащена промышленными FDM/SLA-принтерами для студенческих инженерных и IT-стартапов.'
                      : 'Озмоишгоҳи прототипсозии фаврӣ ва 3D-чопи Парки технологии ДДҲБСТ бо таҷҳизоти муосир барои лоиҳаҳои донишҷӯён муҷаҳҳаз шудааст.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono-tabular text-[11px]">
                    <div className="rounded-lg bg-white/5 p-2 border border-white/10">
                      <div className="text-slate-400">Материал / Мавод</div>
                      <div className="text-amber-300 font-semibold">PLA+ / PETG / Resin</div>
                    </div>
                    <div className="rounded-lg bg-white/5 p-2 border border-white/10">
                      <div className="text-slate-400">Статус / Ҳолат</div>
                      <div className="text-emerald-300 font-semibold">
                        {isRu ? 'Готов к печати' : 'Омода ба чоп'}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="leading-relaxed text-slate-300">
                    {isRu
                      ? 'Учебная компьютерная лаборатория ДДҲБСТ подключена к гигабитной кампусной сети e-Campus, системе электронного тестирования и базам правовой информации.'
                      : 'Синфхонаи компютерии ДДҲБСТ ба шабакаи баландсуръати e-Campus, низоми тестикунонии электронӣ ва пойгоҳи маълумоти ҳуқуқӣ пайваст аст.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono-tabular text-[11px]">
                    <div className="rounded-lg bg-white/5 p-2 border border-white/10">
                      <div className="text-slate-400">Рабочих мест</div>
                      <div className="text-sky-300 font-semibold">24+ PC · Dual LAN</div>
                    </div>
                    <div className="rounded-lg bg-white/5 p-2 border border-white/10">
                      <div className="text-slate-400">Доступ / Дастрасӣ</div>
                      <div className="text-emerald-300 font-semibold">08:00 – 18:00</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
