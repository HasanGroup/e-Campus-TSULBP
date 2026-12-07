import type {
  CampusScheduleMode,
  CampusScheduleStatus,
  LightingMode,
} from '../types/campus';

export const LIGHTING_MODE_HOURS: Record<LightingMode, number> = {
  morning: 8.0,
  day: 10.5,
  midday: 13.0,
  sunset: 18.5,
  night: 22.0,
};

export function inferLightingModeFromHour(hours: number): LightingMode {
  if (hours < 9.25) return 'morning';
  if (hours < 11.75) return 'day';
  if (hours < 16.5) return 'midday';
  if (hours < 20.0) return 'sunset';
  return 'night';
}

export function formatTimeHours(hours: number): string {
  const clamped = Math.max(0, Math.min(24, hours));
  if (clamped >= 23.95) return '24:00';
  const h = Math.floor(clamped);
  const m = Math.round((clamped - h) * 60);
  const hh = m === 60 ? h + 1 : h;
  const mm = m === 60 ? 0 : m;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getCampusScheduleStatus(
  timeHours: number,
  scheduleMode: CampusScheduleMode = 'auto'
): CampusScheduleStatus {
  const base = computeBaseScheduleStatus(timeHours);
  if (base.isNight || scheduleMode === 'auto') {
    return base;
  }
  if (scheduleMode === 'break') {
    return {
      ...base,
      isCampusOpen: true,
      isBreak: true,
      occupancyPct: Math.max(base.occupancyPct, 88),
      labelRu: base.isBreak ? base.labelRu : 'Перемена · Переход между парами',
      labelTj: base.isBreak ? base.labelTj : 'Танаффус · Гузариш байни дарсҳо',
      subLabelRu: 'Дворы и коридоры оживлены · Преподаватели на кафедрах',
      subLabelTj: 'Саҳн ва долонҳо зиндаанд · Омӯзгорон дар кафедраҳо',
    };
  }
  return {
    ...base,
    isCampusOpen: true,
    isBreak: false,
    occupancyPct: Math.max(base.occupancyPct, 94),
    labelRu:
      !base.isBreak && base.phaseId.startsWith('pair_')
        ? base.labelRu
        : 'Идёт пара · Занятия в аудиториях',
    labelTj:
      !base.isBreak && base.phaseId.startsWith('pair_')
        ? base.labelTj
        : 'Дарс рафта истодааст · Машғулият',
    subLabelRu: 'Лекции, лаборатории и конференц-зал заполнены',
    subLabelTj: 'Лексияҳо, лабораторияҳо ва маҷлисгоҳ пуранд',
  };
}

function computeBaseScheduleStatus(timeHours: number): CampusScheduleStatus {
  const formattedTime = formatTimeHours(timeHours);

  if (timeHours < 7.5) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'early_morning',
      labelRu: 'Утро · Подготовка',
      labelTj: 'Субҳ · Омодагӣ',
      subLabelRu: 'Кампус открывается к 07:30',
      subLabelTj: 'Шаҳрак соати 07:30 кушода мешавад',
      isCampusOpen: false,
      isNight: false,
      isBreak: false,
      occupancyPct: 10,
    };
  }
  if (timeHours < 8.0) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'arrival',
      labelRu: 'Сбор студентов',
      labelTj: 'Ҷамъомади донишҷӯён',
      subLabelRu: 'Скоро звонок на 1-ю пару',
      subLabelTj: 'Ба зудӣ занги дарси 1-ум',
      isCampusOpen: true,
      isNight: false,
      isBreak: true,
      occupancyPct: 75,
    };
  }
  if (timeHours < 9.333) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'pair_1',
      labelRu: '1-я пара · Идёт занятие',
      labelTj: 'Дарси 1-ум · Машғулият',
      subLabelRu: '08:00 – 09:20 · Учебные корпуса открыты',
      subLabelTj: '08:00 – 09:20 · Биноҳои таълимӣ кушодаанд',
      isCampusOpen: true,
      isNight: false,
      isBreak: false,
      occupancyPct: 92,
    };
  }
  if (timeHours < 9.583) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'break_1',
      labelRu: 'Перемена · Переход в корпуса',
      labelTj: 'Танаффус · Гузариш байни биноҳо',
      subLabelRu: '09:20 – 09:35 · Звонок на перемену',
      subLabelTj: '09:20 – 09:35 · Занги танаффус',
      isCampusOpen: true,
      isNight: false,
      isBreak: true,
      occupancyPct: 95,
    };
  }
  if (timeHours < 10.917) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'pair_2',
      labelRu: '2-я пара · Идёт занятие',
      labelTj: 'Дарси 2-юм · Машғулият',
      subLabelRu: '09:35 – 10:55 · Активная учёба',
      subLabelTj: '09:35 – 10:55 · Раванди таълим',
      isCampusOpen: true,
      isNight: false,
      isBreak: false,
      occupancyPct: 96,
    };
  }
  if (timeHours < 11.167) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'break_2',
      labelRu: 'Перемена · Студенты во дворе',
      labelTj: 'Танаффус · Донишҷӯён дар саҳн',
      subLabelRu: '10:55 – 11:10 · Переход на 3-ю пару',
      subLabelTj: '10:55 – 11:10 · Гузариш ба дарси 3-юм',
      isCampusOpen: true,
      isNight: false,
      isBreak: true,
      occupancyPct: 95,
    };
  }
  if (timeHours < 12.5) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'pair_3',
      labelRu: '3-я пара · Идёт занятие',
      labelTj: 'Дарси 3-юм · Машғулият',
      subLabelRu: '11:10 – 12:30 · Лекции и семинары',
      subLabelTj: '11:10 – 12:30 · Лексияҳо ва семинарҳо',
      isCampusOpen: true,
      isNight: false,
      isBreak: false,
      occupancyPct: 94,
    };
  }
  if (timeHours < 13.5) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'lunch',
      labelRu: 'Обеденный перерыв',
      labelTj: 'Танаффуси нисфирӯзӣ',
      subLabelRu: '12:30 – 13:30 · Прогулки по аллее',
      subLabelTj: '12:30 – 13:30 · Сайругашт дар хиёбон',
      isCampusOpen: true,
      isNight: false,
      isBreak: true,
      occupancyPct: 88,
    };
  }
  if (timeHours < 14.833) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'pair_4',
      labelRu: '4-я пара · Вторая смена',
      labelTj: 'Дарси 4-ум · Басти дуюм',
      subLabelRu: '13:30 – 14:50 · Занятия в аудиториях',
      subLabelTj: '13:30 – 14:50 · Дарсҳо дар синфхонаҳо',
      isCampusOpen: true,
      isNight: false,
      isBreak: false,
      occupancyPct: 82,
    };
  }
  if (timeHours < 15.083) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'break_4',
      labelRu: 'Перемена',
      labelTj: 'Танаффус',
      subLabelRu: '14:50 – 15:05 · Переход на 5-ю пару',
      subLabelTj: '14:50 – 15:05 · Гузариш ба дарси 5-ум',
      isCampusOpen: true,
      isNight: false,
      isBreak: true,
      occupancyPct: 78,
    };
  }
  if (timeHours < 16.417) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'pair_5',
      labelRu: '5-я пара · Идёт занятие',
      labelTj: 'Дарси 5-ум · Машғулият',
      subLabelRu: '15:05 – 16:25 · Лаборатории и кафедры',
      subLabelTj: '15:05 – 16:25 · Лабораторияҳо ва кафедраҳо',
      isCampusOpen: true,
      isNight: false,
      isBreak: false,
      occupancyPct: 70,
    };
  }
  if (timeHours < 19.0) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'evening_study',
      labelRu: 'Библиотека и спортзал',
      labelTj: 'Китобхона ва толори варзишӣ',
      subLabelRu: '16:25 – 19:00 · Кружки и технопарк',
      subLabelTj: '16:25 – 19:00 · Маҳфилҳо ва парки технологӣ',
      isCampusOpen: true,
      isNight: false,
      isBreak: false,
      occupancyPct: 45,
    };
  }
  if (timeHours < 20.0) {
    return {
      timeHours,
      formattedTime,
      phaseId: 'closing',
      labelRu: 'Завершение дня',
      labelTj: 'Анҷоми рӯзи таълимӣ',
      subLabelRu: '19:00 – 20:00 · Студенты покидают кампус',
      subLabelTj: '19:00 – 20:00 · Донишҷӯён шаҳракро тарк мекунанд',
      isCampusOpen: false,
      isNight: false,
      isBreak: false,
      occupancyPct: 12,
    };
  }
  return {
    timeHours,
    formattedTime,
    phaseId: 'night',
    labelRu: 'Кампус закрыт (Ночь)',
    labelTj: 'Шаҳрак баста аст (Шаб)',
    subLabelRu: '20:00 – 06:00 · Дежурное освещение',
    subLabelTj: '20:00 – 06:00 · Равшании шабона',
    isCampusOpen: false,
    isNight: true,
    isBreak: false,
    occupancyPct: 0,
  };
}
