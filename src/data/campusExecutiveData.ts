import { siteVecToWorld } from './campusData';
import type {
  CampusScheduleMode,
  SmartRoomStatus,
  TechnoparkProjectId,
} from '../types/campus';

export interface VipTourStop {
  id: string;
  titleRu: string;
  titleTj: string;
  titleEn: string;
  subtitleRu: string;
  subtitleTj: string;
  subtitleEn: string;
  position: [number, number, number];
  target: [number, number, number];
  inspectBuildingId?: string;
  inspectFloor?: number;
}

export const VIP_TOUR_STOPS: VipTourStop[] = [
  {
    id: 'vip_facade',
    titleRu: '1. Парадный фасад ТГУПБП (Ректорат)',
    titleTj: '1. Намои асосии ДДҲБСТ (Раёсат)',
    titleEn: '1. Main Ceremonial Facade (Rectorate)',
    subtitleRu: 'Главный 7-этажный корпус с восточно-классическим порталом и площадью фонтана',
    subtitleTj: 'Бинои асосии 7-ошёна бо даромадгоҳи шарқӣ ва майдони фаввора',
    subtitleEn: '7-story flagship academic tower with classical eastern portal & fountain plaza',
    position: siteVecToWorld(-42, 16, 62),
    target: siteVecToWorld(-86, 11.5, 20),
  },
  {
    id: 'vip_rector_f2',
    titleRu: '2. Приёмная ректора · 2-й этаж',
    titleTj: '2. Қабулгоҳи ректор · Ошёнаи 2',
    titleEn: '2. Rector Reception · 2nd Floor',
    subtitleRu: 'Административный этаж: Приёмная 202, Кабинет ректора 201 и Зал учёного совета',
    subtitleTj: 'Ошёнаи маъмурӣ: Қабулгоҳи 202, Ҳуҷраи ректор 201 ва Толори шӯрои илмӣ',
    subtitleEn: 'Executive wing: Reception 202, Rector Office 201, and Academic Council Hall',
    position: siteVecToWorld(-73, 7.6, 20.3),
    target: siteVecToWorld(-94, 5.6, 15.2),
    inspectBuildingId: 'rectorate',
    inspectFloor: 2,
  },
  {
    id: 'vip_conf_f6',
    titleRu: '3. Большой конференц-зал · 6-й этаж',
    titleTj: '3. Толори бузурги конфронс · Ошёнаи 6',
    titleEn: '3. Grand Conference Hall · 6th Floor',
    subtitleRu: 'Актовый зал (каб. 601) со сценой, экраном форума и местами для делегаций',
    subtitleTj: 'Толори маҷлисгоҳ (ҳуҷ. 601) бо саҳна, экрани форум ва ҷойҳои меҳмонон',
    subtitleEn: 'Auditorium 601 hosting academic summits, forums, and international delegations',
    position: siteVecToWorld(-73, 21.8, 20.0),
    target: siteVecToWorld(-106, 19.6, 20.0),
    inspectBuildingId: 'rectorate',
    inspectFloor: 6,
  },
  {
    id: 'vip_lab_f4',
    titleRu: '4. Компьютерный класс · 4-й этаж',
    titleTj: '4. Синфхонаи компютерӣ · Ошёнаи 4',
    titleEn: '4. IT Computer Lab · 4th Floor',
    subtitleRu: 'Лаборатория 402 с гигабитной сетью, цифровыми тестами и проектными станциями',
    subtitleTj: 'Озмоишгоҳи 402 бо шабакаи баландсуръат ва пойгоҳҳои лоиҳакашӣ',
    subtitleEn: 'Lab 402 equipped with gigabit LAN, e-testing systems, and design workstations',
    position: siteVecToWorld(-85.5, 14.3, 22.0),
    target: siteVecToWorld(-87.0, 12.6, 15.2),
    inspectBuildingId: 'rectorate',
    inspectFloor: 4,
  },
  {
    id: 'vip_technopark',
    titleRu: '5. Технопарк ДДҲБСТ',
    titleTj: '5. Парки технологии ДДҲБСТ',
    titleEn: '5. TSULBP Innovation Technopark',
    subtitleRu: 'Центр 3D-прототипирования и выставка студенческих IT-стартапов',
    subtitleTj: 'Маркази 3D-прототипсозӣ ва намоишгоҳи стартапҳои донишҷӯён',
    subtitleEn: '3D prototyping hub and showcase of student engineering & software startups',
    position: siteVecToWorld(46, 7.5, 36),
    target: siteVecToWorld(46, 2.6, 19),
    inspectBuildingId: 'east_rotunda_hall',
    inspectFloor: 1,
  },
  {
    id: 'vip_library',
    titleRu: '6. Научная библиотека',
    titleTj: '6. Китобхонаи илмӣ',
    titleEn: '6. Scientific Library',
    subtitleRu: 'Двухэтажный комплекс с читальным залом, электронным каталогом и книжным фондом',
    subtitleTj: 'Маҷмааи дуошёна бо толори хониш, феҳристи электронӣ ва хазинаи китоб',
    subtitleEn: '2-story library housing digital catalog terminals, reading rooms, and archives',
    position: siteVecToWorld(64, 9.5, 4),
    target: siteVecToWorld(44, 3.2, -12),
    inspectBuildingId: 'building_5_new',
    inspectFloor: 1,
  },
  {
    id: 'vip_stadium',
    titleRu: '7. Центральный стадион кампуса',
    titleTj: '7. Варзишгоҳи марказии шаҳрак',
    titleEn: '7. Central Campus Stadium',
    subtitleRu: 'Университетское футбольное поле, тартановые дорожки и трибуны для соревнований',
    subtitleTj: 'Майдони футбол, роҳравҳои дав ва минбарҳо барои мусобиқаҳои донишгоҳӣ',
    subtitleEn: 'Regulation turf pitch, running track lanes, bleachers, and floodlit arena',
    position: siteVecToWorld(26, 18, 22),
    target: siteVecToWorld(2, 1.5, -10),
  },
];

export type StoryBeatKind =
  | 'sprint_late'
  | 'dean_encounter'
  | 'elevator_breakdown'
  | 'pc_battle_4f'
  | 'tech_drone_and_goal'
  | 'award_ceremony_6f'
  | 'drone_fpv_finale';

export interface CinemaTrailerScene {
  id: string;
  sceneNum: number;
  durationSec: number;
  storyKind: StoryBeatKind;
  labelRu: string;
  labelTj: string;
  labelEn: string;
  subtitleRu: string;
  subtitleTj: string;
  subtitleEn: string;
  startPos: [number, number, number];
  midPos?: [number, number, number];
  endPos: [number, number, number];
  startTarget: [number, number, number];
  midTarget?: [number, number, number];
  endTarget: [number, number, number];
  timeOfDay: number;
  inspectBuildingId?: string;
  inspectFloor?: number;
  keepFullExterior?: boolean;
  /** Split normalized scene progress [0..1] for crisp 2-beat montage inside one scene */
  splitAtU?: number;
  secondaryStartPos?: [number, number, number];
  secondaryStartTarget?: [number, number, number];
  secondaryInspectBuildingId?: string;
  secondaryInspectFloor?: number;
  secondaryKeepFullExterior?: boolean;
  /** Activate holographic 3D X-Ray blueprint cutaway during normalized scene window */
  xrayWindow?: [number, number];
  /** Animate glass elevator ride during the scene */
  elevatorRide?: {
    buildingId: string;
    fromFloor: number;
    toFloor: number;
  };
  /** Automatically swing open interactive entrance doors near this site-local point */
  openDoorsNear?: [number, number, number];
  /** Site-local waypoints for the 3P GTA student hero walk/sprint */
  studentWalkPath?: Array<[number, number, number]>;
}

/**
 * 55-Second 7-Scene GTA / "Sherlock" Detective Thriller Reels Story (7+8+9+9+9+6+7 = 55s)
 */
export const CINEMA_TRAILER_SCENES: CinemaTrailerScene[] = [
  {
    id: 'story_1_late_sprint',
    sceneNum: 1,
    durationSec: 7,
    storyKind: 'sprint_late',
    labelRu: 'Сцена 1 · Тревожный вызов у входа',
    labelTj: 'Саҳнаи 1 · Занги таъҷилӣ дар даромадгоҳ',
    labelEn: 'Scene 1 · Urgent Alert at Entrance',
    subtitleRu: 'За 1 час до защиты из Технопарка пропал главный AI-проект... 🕵️‍♂️📱',
    subtitleTj: '1 соат пеш аз ҳимоя аз Технопарк лоиҳаи асосии AI гум шуд... 🕵️‍♂️📱',
    subtitleEn: '1 hour before defense, the main AI project vanished from Technopark... 🕵️‍♂️📱',
    startPos: siteVecToWorld(-47.0, 1.85, 53.5),
    endPos: siteVecToWorld(-66.0, 2.48, 22.6),
    startTarget: siteVecToWorld(-51.0, 1.45, 47.0),
    endTarget: siteVecToWorld(-66.55, 2.35, 20.4),
    timeOfDay: 17.6,
    inspectBuildingId: 'rectorate',
    inspectFloor: 1,
    keepFullExterior: true,
    openDoorsNear: [-65.5, 0.9, 28.8],
    studentWalkPath: [
      [-48.0, 0.08, 52.0],
      [-55.5, 0.08, 41.5],
      [-65.5, 0.9, 32.0],
      [-65.8, 0.9, 28.8],
      [-66.35, 0.9, 25.4],
      [-66.55, 0.9, 21.0],
    ],
  },
  {
    id: 'story_2_dean_assignment',
    sceneNum: 2,
    durationSec: 8,
    storyKind: 'dean_encounter',
    labelRu: 'Сцена 2 · Допрос и улика в холле 1-го этажа',
    labelTj: 'Саҳнаи 2 · Пурсиш ва далел дар ошёнаи 1',
    labelEn: 'Scene 2 · Lobby Interrogation & Clue',
    subtitleRu: 'Декан: «Камеры отключили 10 минут назад. Ищи улики!» 🔍📋',
    subtitleTj: 'Декан: «Камераҳо 10 дақиқа пеш хомӯш шуданд. Далелҳоро ёб!» 🔍📋',
    subtitleEn: 'Dean: "Cameras were cut 10 minutes ago. Find the clues!" 🔍📋',
    startPos: siteVecToWorld(-66.0, 2.48, 22.2),
    midPos: siteVecToWorld(-65.95, 2.46, 21.9),
    endPos: siteVecToWorld(-66.05, 2.48, 21.75),
    startTarget: siteVecToWorld(-65.85, 2.35, 19.6),
    midTarget: siteVecToWorld(-65.6, 2.32, 19.65),
    endTarget: siteVecToWorld(-67.3, 1.35, 17.4),
    timeOfDay: 17.8,
    inspectBuildingId: 'rectorate',
    inspectFloor: 1,
    keepFullExterior: false,
  },
  {
    id: 'story_3_elevator_breakdown',
    sceneNum: 3,
    durationSec: 9,
    storyKind: 'elevator_breakdown',
    labelRu: 'Сцена 3 · Ловушка в лифте',
    labelTj: 'Саҳнаи 3 · Дом дар лифт',
    labelEn: 'Scene 3 · Elevator Sabotage Trap',
    subtitleRu: 'Кто-то заблокировал лифт, чтобы выиграть время... ⚡🛗',
    subtitleTj: 'Касе лифтро баст, то вақт ба даст орад... ⚡🛗',
    subtitleEn: 'Someone locked down the elevator to buy time... ⚡🛗',
    startPos: siteVecToWorld(-68.02, 2.42, 12.12),
    endPos: siteVecToWorld(-71.2, 12.83, 20.6),
    startTarget: siteVecToWorld(-68.92, 2.28, 12.82),
    endTarget: siteVecToWorld(-73.4, 12.55, 19.6),
    timeOfDay: 18.0,
    inspectBuildingId: 'rectorate',
    inspectFloor: 4,
    keepFullExterior: false,
    elevatorRide: {
      buildingId: 'rectorate',
      fromFloor: 1,
      toFloor: 4,
    },
  },
  {
    id: 'story_4_pc_battle_4f',
    sceneNum: 4,
    durationSec: 9,
    storyKind: 'pc_battle_4f',
    labelRu: 'Сцена 4 · Осмотр компьютерного класса 4-го этажа',
    labelTj: 'Саҳнаи 4 · Санҷиши синфхонаи 4-ум ошёна',
    labelEn: 'Scene 4 · 4F Computer Lab Investigation',
    subtitleRu: 'Улика найдена: следы взлома на 4-м этаже и чужой пропуск! 💻🔐',
    subtitleTj: 'Далел ёфт шуд: изи рахна дар ошёнаи 4 ва рухсатномаи бегона! 💻🔐',
    subtitleEn: 'Clue found: breach traces on 4F and a dropped keycard! 💻🔐',
    startPos: siteVecToWorld(-81.2, 12.83, 17.0),
    midPos: siteVecToWorld(-85.8, 12.83, 17.3),
    endPos: siteVecToWorld(-85.95, 12.78, 16.95),
    startTarget: siteVecToWorld(-83.6, 12.55, 16.3),
    midTarget: siteVecToWorld(-86.4, 12.45, 15.6),
    endTarget: siteVecToWorld(-86.25, 12.25, 15.62),
    timeOfDay: 18.3,
    xrayWindow: [0.3, 0.88],
    inspectBuildingId: 'rectorate',
    inspectFloor: 4,
    keepFullExterior: false,
  },
  {
    id: 'story_5_technopark_goal',
    sceneNum: 5,
    durationSec: 9,
    storyKind: 'tech_drone_and_goal',
    labelRu: 'Сцена 5 · Погоня с дроном до Стадиона',
    labelTj: 'Саҳнаи 5 · Таъқиб бо дрон то Варзишгоҳ',
    labelEn: 'Scene 5 · Technopark Drone Chase to Stadium',
    subtitleRu: 'Дрон Технопарка засёк беглеца у стадиона! 🚁🎯',
    subtitleTj: 'Дрони Технопарк гурезаро дар назди варзишгоҳ пайдо кард! 🚁🎯',
    subtitleEn: 'Technopark drone locked onto the suspect at the Stadium! 🚁🎯',
    startPos: siteVecToWorld(45.5, 2.23, 21.8),
    midPos: siteVecToWorld(47.2, 2.23, 21.2),
    endPos: siteVecToWorld(3.9, 1.72, 14.3),
    startTarget: siteVecToWorld(47.2, 2.1, 22.8),
    midTarget: siteVecToWorld(46.0, 2.55, 24.5),
    endTarget: siteVecToWorld(1.8, 1.35, 14.6),
    secondaryStartPos: siteVecToWorld(13.6, 1.72, 10.2),
    secondaryStartTarget: siteVecToWorld(10.5, 1.35, 11.4),
    timeOfDay: 18.6,
    splitAtU: 0.42,
    inspectBuildingId: 'east_rotunda_hall',
    inspectFloor: 1,
    keepFullExterior: false,
    secondaryKeepFullExterior: true,
    openDoorsNear: [46, 0.9, 24.3],
  },
  {
    id: 'story_6_award_ceremony',
    sceneNum: 6,
    durationSec: 6,
    storyKind: 'award_ceremony_6f',
    labelRu: 'Сцена 6 · Триумф в зале на 6-м этаже',
    labelTj: 'Саҳнаи 6 · Ғалаба дар толори ошёнаи 6',
    labelEn: 'Scene 6 · 6F Grand Hall Triumph',
    subtitleRu: 'Проект спасён. Защита на высший балл! 🏆🎓',
    subtitleTj: 'Лоиҳа наҷот ёфт. Ҳимоя бо баҳои аъло! 🏆🎓',
    subtitleEn: 'Project recovered. Top-marks thesis defense! 🏆🎓',
    startPos: siteVecToWorld(-102.6, 20.28, 18.8),
    midPos: siteVecToWorld(-104.5, 20.28, 19.0),
    endPos: siteVecToWorld(-48.0, 38.0, 68.0),
    startTarget: siteVecToWorld(-106.4, 20.0, 19.6),
    midTarget: siteVecToWorld(-106.4, 20.05, 19.9),
    endTarget: siteVecToWorld(-80.0, 16.0, 22.0),
    secondaryStartPos: siteVecToWorld(-84.5, 29.0, 26.5),
    secondaryStartTarget: siteVecToWorld(-86.0, 18.0, 20.0),
    timeOfDay: 18.9,
    splitAtU: 0.56,
    inspectBuildingId: 'rectorate',
    inspectFloor: 6,
    keepFullExterior: false,
    secondaryKeepFullExterior: true,
  },
  {
    id: 'story_7_drone_fpv_finale',
    sceneNum: 7,
    durationSec: 7,
    storyKind: 'drone_fpv_finale',
    labelRu: 'Сцена 7 · Финал над ночным кампусом (v1.0)',
    labelTj: 'Саҳнаи 7 · Анҷом дар болои шаҳраки шабона (v1.0)',
    labelEn: 'Scene 7 · Night Campus Finale & v1.0',
    subtitleRu:
      'ЭТО ТОЛЬКО 1-Я ВЕРСИЯ (v1.0). ВПЕРЕДИ ЕЩЁ ДОЛГИЙ ПУТЬ ДО ПОЛНОГО РЕАЛИЗМА — ТЕРПЕНИЕ, ДАЛЬШЕ БУДЕТ КРУЧЕ! 🔥 ЗАХОДИТЕ И ИССЛЕДУЙТЕ КАМПУС!',
    subtitleTj:
      'ИН ТАНҲО ВЕРСИЯИ 1-УМ (v1.0) АСТ. ДАР ПЕШ РОҲИ ДАРОЗ ТО ВОҚЕИЯТИ ПУРРА — САБР КУНЕД, БОЗ ҲАМ ЗӮРТАР МЕШАВАД! 🔥 ВОРИД ШАВЕД ВА КАМПУСРО КАШФ КУНЕД!',
    subtitleEn:
      'THIS IS ONLY VERSION 1.0 (v1.0). A LONG ROAD TO FULL REALISM AHEAD — STAY TUNED, IT GETS EVEN BETTER! 🔥 JUMP IN AND EXPLORE!',
    startPos: siteVecToWorld(-64.9, 2.48, 33.1),
    midPos: siteVecToWorld(-56.0, 7.6, 46.5),
    endPos: siteVecToWorld(-44.0, 15.5, 68.0),
    startTarget: siteVecToWorld(-65.5, 2.25, 31.6),
    midTarget: siteVecToWorld(-74.0, 6.2, 26.0),
    endTarget: siteVecToWorld(-80.0, 10.5, 21.0),
    timeOfDay: 19.2,
    keepFullExterior: true,
  },
];

export interface CampusPassportStat {
  id: string;
  value: string;
  labelRu: string;
  labelTj: string;
  labelEn: string;
  hintRu: string;
  hintTj: string;
  hintEn: string;
  buildingId: string;
  floor?: number;
  accent: string;
}

export const CAMPUS_PASSPORT_STATS: CampusPassportStat[] = [
  {
    id: 'stat_buildings',
    value: '7',
    labelRu: 'Корпусов и зон',
    labelTj: 'Бино ва иншоот',
    labelEn: 'Buildings & Zones',
    hintRu: 'Ректорат (7 эт.), 2-й, 5-й, Технопарк, Библиотека, Спортзал, Стадион',
    hintTj: 'Раёсат (7 ош.), биноҳои 2 ва 5, Технопарк, Китобхона, Толори варзиш, Варзишгоҳ',
    hintEn: 'Rectorate (7F), Academic 2 & 5, Technopark, Library, Gym, Stadium',
    buildingId: 'rectorate',
    accent: 'amber',
  },
  {
    id: 'stat_rooms',
    value: '48+',
    labelRu: 'Учебных аудиторий',
    labelTj: 'Синфхонаҳои таълимӣ',
    labelEn: 'Classrooms & Halls',
    hintRu: 'Интерактивные классы, лекционные и Актовый зал на 6 этаже',
    hintTj: 'Синфхонаҳои интерактивӣ, лексионӣ ва Толори маҷлисгоҳ (ош. 6)',
    hintEn: 'Interactive classrooms, lecture rooms & 6th-floor Grand Auditorium',
    buildingId: 'rectorate',
    floor: 6,
    accent: 'sky',
  },
  {
    id: 'stat_labs',
    value: '4',
    labelRu: 'IT-класса и 3D-хаб',
    labelTj: 'IT-синф ва 3D-марказ',
    labelEn: 'IT Labs & 3D Hub',
    hintRu: 'Компьютерные лаборатории 4-х этажей и Технопарк с 3D-принтерами',
    hintTj: 'Озмоишгоҳҳои компютерии ошёнаи 4 ва Технопарк бо 3D-принтерҳо',
    hintEn: '4th-floor computer labs & Technopark prototyping center',
    buildingId: 'east_rotunda_hall',
    accent: 'emerald',
  },
  {
    id: 'stat_faculties',
    value: '6 / 22',
    labelRu: 'Факультетов и кафедр',
    labelTj: 'Факултет ва кафедра',
    labelEn: 'Faculties & Depts',
    hintRu: 'Право, Бизнес, Финансы, Политология, Инновационные технологии',
    hintTj: 'Ҳуқуқшиносӣ, Бизнес, Молия, Сиёсатшиносӣ, Технологияҳои инноватсионӣ',
    hintEn: 'Law, Business, Finance, Political Science & Innovation Tech',
    buildingId: 'northeast_main_hall',
    floor: 2,
    accent: 'violet',
  },
  {
    id: 'stat_library',
    value: '180K+',
    labelRu: 'Фонд библиотеки',
    labelTj: 'Хазинаи китобхона',
    labelEn: 'Library Volumes',
    hintRu: 'Научная библиотека с электронным каталогом и читальным залом',
    hintTj: 'Китобхонаи илмӣ бо феҳристи электронӣ ва толори хониш',
    hintEn: 'Scientific library with reading room & electronic catalog',
    buildingId: 'building_5_new',
    accent: 'cyan',
  },
  {
    id: 'stat_sport',
    value: '1993',
    labelRu: 'Год основания',
    labelTj: 'Соли таъсис',
    labelEn: 'Founded Year',
    hintRu: '6 500+ студентов · Центральный стадион и крытый Спортзал',
    hintTj: '6 500+ донишҷӯ · Варзишгоҳи марказӣ ва Толори варзишӣ',
    hintEn: '6,500+ students · Central Stadium & Indoor Sports Arena',
    buildingId: 'stadium',
    accent: 'rose',
  },
];

export interface TechnoparkProject {
  id: TechnoparkProjectId;
  title: string;
  taglineRu: string;
  taglineTj: string;
  taglineEn: string;
  descRu: string;
  descTj: string;
  descEn: string;
  author: string;
  stack: string[];
  badgeColor: string;
  standSitePos: [number, number, number];
}

export const TECHNOPARK_PROJECTS: TechnoparkProject[] = [
  {
    id: 'mars',
    title: 'Mars Mission Simulator',
    taglineRu: '3D-симулятор экспедиции и физики марсохода',
    taglineTj: '3D-симулятори экспедитсия ва физикаи марсгард',
    taglineEn: '3D Mars Rover Expedition & Telemetry Simulator',
    descRu: 'Интерактивная 3D-среда с симуляцией гравитации Марса (3.71 м/с²), пылевых бурь, солнечных батарей и управления ровером для обучения студентов моделированию физических систем.',
    descTj: 'Муҳити интерактивии 3D бо симулятсияи ҷозибаи Миррих (3.71 м/с²), панелҳои офтобӣ ва идораи марсгард барои омӯзиши моделсозии рақамӣ.',
    descEn: 'Interactive 3D simulation featuring Martian gravity (3.71 m/s²), dust storm telemetry, solar power balancing, and real-time rover physics.',
    author: 'Hasan Group · Группа 1-31.03.04.08',
    stack: ['Three.js', 'WebGL Physics', 'React', 'TypeScript'],
    badgeColor: '#f97316',
    standSitePos: [46 - 3.2, 0.9, 19 - 3.8],
  },
  {
    id: 'vtortj',
    title: 'VtorTj',
    taglineRu: 'Эко-платформа умной переработки вторсырья',
    taglineTj: 'Платформаи экологии коркарди дубораи партовҳо',
    taglineEn: 'Smart Recycling & Green Logistics Platform',
    descRu: 'Цифровой сервис для студентов и жителей Худжанда: карта пунктов приёма пластика, бумаги и электроники, бонусная геймификация и эко-аналитика для кампуса ДДҲБСТ.',
    descTj: 'Хизматрасонии рақамӣ барои донишҷӯён ва сокинони Хуҷанд: харитаи нуқтаҳои қабули пластик ва коғаз, холҳои бонусӣ ва таҳлили экологӣ.',
    descEn: 'Regional sustainability platform mapping plastic, paper, and e-waste drop-off hubs across Khujand with student eco-rewards.',
    author: 'Студенческая команда Технопарка ДДҲБСТ',
    stack: ['Geo Maps', 'GreenTech', 'PWA', 'Analytics'],
    badgeColor: '#10b981',
    standSitePos: [46, 0.9, 19 - 3.8],
  },
  {
    id: 'vatan360',
    title: 'Ватан 360',
    taglineRu: 'Виртуальные 360° туры по наследию Таджикистана',
    taglineTj: 'Сайри виртуалии 360° ба ёдгориҳои Тоҷикистон',
    taglineEn: 'Interactive 360° Cultural Heritage Tours of Tajikistan',
    descRu: 'Образовательный портал с панорамами исторических крепостей Худжанда, Саразма и культурных памятников Таджикистана в формате WebVR/360° на трёх языках.',
    descTj: 'Портали таълимӣ бо намоишҳои 360° аз қалъаи Хуҷанд, Саразм ва ёдгориҳои таърихии Тоҷикистон бо се забон.',
    descEn: 'Three-language WebVR heritage platform showcasing 360° panoramas of Khujand Fortress, Sarazm, and Tajik cultural landmarks.',
    author: 'Лаборатория веб-дизайна · ТГУПБП',
    stack: ['WebVR 360°', 'WebGL', 'Cultural Heritage'],
    badgeColor: '#38bdf8',
    standSitePos: [46 + 3.2, 0.9, 19 - 3.8],
  },
];

export interface CafeteriaMenuItem {
  id: string;
  nameRu: string;
  nameTj: string;
  nameEn: string;
  categoryRu: string;
  categoryTj: string;
  categoryEn: string;
  priceTjs: number;
  noteRu: string;
  noteTj: string;
  noteEn: string;
}

export const CAFETERIA_MENU: CafeteriaMenuItem[] = [
  {
    id: 'caf_osh',
    nameRu: 'Плов худжандский (порция)',
    nameTj: 'Оши палови хуҷандӣ',
    nameEn: 'Khujand Plov (Full Portion)',
    categoryRu: 'Горячее блюдо',
    categoryTj: 'Хӯроки гарм',
    categoryEn: 'Hot Dish',
    priceTjs: 18,
    noteRu: 'Свежий салат ачичук и лепёшка включены',
    noteTj: 'Бо хӯриши тару тоза ва нон',
    noteEn: 'Served with fresh tomato salad & bread',
  },
  {
    id: 'caf_sambusa',
    nameRu: 'Самбуса тандырная (2 шт.)',
    nameTj: 'Самбӯсаи танӯрӣ (2 дона)',
    nameEn: 'Tandoor Sambusa (2 pcs)',
    categoryRu: 'Выпечка',
    categoryTj: 'Пухтупаз',
    categoryEn: 'Bakery',
    priceTjs: 12,
    noteRu: 'С говядиной и зеленью, горячая на перемене',
    noteTj: 'Бо гӯшти гов ва кабудӣ',
    noteEn: 'Beef & herb pastry baked fresh between classes',
  },
  {
    id: 'caf_shurbo',
    nameRu: 'Шурбо домашнее',
    nameTj: 'Шӯрбои хонагӣ',
    nameEn: 'Traditional Shurbo Soup',
    categoryRu: 'Первое блюдо',
    categoryTj: 'Таоми якум',
    categoryEn: 'Soup',
    priceTjs: 15,
    noteRu: 'Свежие овощи и зелень',
    noteTj: 'Бо сабзавоти тару тоза',
    noteEn: 'Rich broth with fresh vegetables & herbs',
  },
  {
    id: 'caf_combo',
    nameRu: 'Комбо «Студент ДДҲБСТ»',
    nameTj: 'Комбои «Донишҷӯи ДДҲБСТ»',
    nameEn: 'TSULBP Student Combo',
    categoryRu: 'Комплекс',
    categoryTj: 'Маҷмӯа',
    categoryEn: 'Meal Deal',
    priceTjs: 22,
    noteRu: 'Гарнир с котлетой + салат + компот/чай',
    noteTj: 'Хӯроки гарм + хӯриш + чой ё компот',
    noteEn: 'Main dish + salad + tea or fruit compote',
  },
  {
    id: 'caf_lagman',
    nameRu: 'Лагман жареный / бульон',
    nameTj: 'Лағмони бирён / шӯрбо',
    nameEn: 'Hand-Pulled Lagman',
    categoryRu: 'Горячее блюдо',
    categoryTj: 'Хӯроки гарм',
    categoryEn: 'Hot Dish',
    priceTjs: 20,
    noteRu: 'Подаётся с 11:30 до 15:30',
    noteTj: 'Аз соати 11:30 то 15:30',
    noteEn: 'Served daily 11:30 – 15:30',
  },
  {
    id: 'caf_tea',
    nameRu: 'Чай зелёный / Кофе Американо',
    nameTj: 'Чойи кабуд / Қаҳваи Американо',
    nameEn: 'Green Tea Pot / Americano',
    categoryRu: 'Напитки',
    categoryTj: 'Нӯшокиҳо',
    categoryEn: 'Beverages',
    priceTjs: 5,
    noteRu: 'Чайник зелёного чая или стакан кофе',
    noteTj: 'Чойник чойи кабуд ё қаҳваи гарм',
    noteEn: 'Traditional pot of green tea or fresh coffee',
  },
];

export interface StudentAchievementItem {
  id: string;
  studentRu: string;
  studentTj: string;
  studentEn: string;
  facultyRu: string;
  facultyTj: string;
  facultyEn: string;
  titleRu: string;
  titleTj: string;
  titleEn: string;
  year: string;
}

export const STUDENT_ACHIEVEMENTS: StudentAchievementItem[] = [
  {
    id: 'ach_hasan',
    studentRu: 'Абдуллоев Хасан (гр. 1-31.03.04.08)',
    studentTj: 'Абдуллоев Ҳасан (гур. 1-31.03.04.08)',
    studentEn: 'Hasan Abdulloev (Group 1-31.03.04.08)',
    facultyRu: 'Факультет инновационных технологий и бухгалтерии',
    facultyTj: 'Факултети технологияҳои инноватсионӣ ва баҳисобгирӣ',
    facultyEn: 'Faculty of Innovation Technologies & Accounting',
    titleRu: 'Создатель e-Campus TSULBP 3D и основатель Hasan Group',
    titleTj: 'Муаллифи e-Campus TSULBP 3D ва муассиси Hasan Group',
    titleEn: 'Creator of e-Campus TSULBP 3D & Founder of Hasan Group',
    year: '2026',
  },
  {
    id: 'ach_it',
    studentRu: 'Команда Технопарка «Sogd Tech»',
    studentTj: 'Дастаи Технопарки «Sogd Tech»',
    studentEn: 'Technopark Team “Sogd Tech”',
    facultyRu: 'Кафедра информационных технологий',
    facultyTj: 'Кафедраи технологияҳои иттилоотӣ',
    facultyEn: 'Department of Information Technologies',
    titleRu: '1-е место на областном хакатоне с проектом VtorTj и 3D-прототипами',
    titleTj: 'Ҷои 1-ум дар хакатони вилоятӣ бо лоиҳаи VtorTj',
    titleEn: '1st Place at Regional Hackathon for VtorTj Eco-Platform',
    year: '2025',
  },
  {
    id: 'ach_law',
    studentRu: 'Студенты юридического факультета',
    studentTj: 'Донишҷӯёни факултети ҳуқуқшиносӣ',
    studentEn: 'Law Faculty Debate & Clinic Team',
    facultyRu: 'Юридический факультет',
    facultyTj: 'Факултети ҳуқуқшиносӣ',
    facultyEn: 'Faculty of Law',
    titleRu: 'Победители республиканской олимпиады по международному и цифровому праву',
    titleTj: 'Ғолибони олимпиадаи ҷумҳуриявӣ оид ба ҳуқуқи байналмилалӣ',
    titleEn: 'National Olympiad Winners in International & Digital Law',
    year: '2025',
  },
  {
    id: 'ach_sport',
    studentRu: 'Сборная ДДҲБСТ по футболу',
    studentTj: 'Дастаи футболи ДДҲБСТ',
    studentEn: 'TSULBP University Football Squad',
    facultyRu: 'Спортивный клуб университета',
    facultyTj: 'Бошгоҳи варзишии донишгоҳ',
    facultyEn: 'University Sports Club',
    titleRu: 'Финалисты межвузовской универсиады Согдийской области',
    titleTj: 'Финалистони универсиадаи байнидонишгоҳии вилояти Суғд',
    titleEn: 'Sughd Regional Inter-University Championship Finalists',
    year: '2025',
  },
];

export interface StudentReviewEntry {
  id: string;
  author: string;
  role: string;
  message: string;
  createdAt: string;
}

export const DEFAULT_STUDENT_REVIEWS: StudentReviewEntry[] = [
  {
    id: 'rev_seed_1',
    author: 'Азиза М.',
    role: 'Студентка 1 курса · Право',
    message: 'Очень помогло найти 402 компьютерный класс и деканат в первый учебный день!',
    createdAt: '2026-09-02',
  },
  {
    id: 'rev_seed_2',
    author: 'Фаррух Т.',
    role: 'Абитуриент · Худжанд',
    message: 'Круто посмотреть Актовый зал на 6 этаже и Технопарк прямо с телефона.',
    createdAt: '2026-09-10',
  },
];

/**
 * Deterministic Smart Campus room occupancy status for Monitoring Mode
 */
export function getRoomSmartStatus(
  label: string,
  highlight: 'lab' | 'hall' | 'office' | 'stairs' | 'lift' | undefined,
  timeHours: number,
  scheduleMode: CampusScheduleMode
): SmartRoomStatus {
  const isNight = timeHours >= 19.2 || timeHours < 7.5;
  if (isNight) return 'free';
  if (highlight === 'lab' || highlight === 'hall') {
    return 'lab_conf';
  }
  const isBreak =
    scheduleMode === 'break' ||
    (scheduleMode === 'auto' &&
      ((timeHours >= 9.3 && timeHours < 9.6) ||
        (timeHours >= 10.9 && timeHours < 11.2) ||
        (timeHours >= 12.5 && timeHours < 13.5)));
  if (isBreak) return 'free';
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) % 997;
  }
  const hourBucket = Math.floor(timeHours);
  return (hash + hourBucket) % 4 === 0 ? 'free' : 'class';
}
