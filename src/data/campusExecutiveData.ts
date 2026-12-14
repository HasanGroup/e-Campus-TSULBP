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
 * 55-Second 7-Scene Close-Up GTA / Bully-Style Student Day Reels Story (7+8+9+9+9+6+7 = 55s)
 */
export const CINEMA_TRAILER_SCENES: CinemaTrailerScene[] = [
  {
    id: 'story_1_late_sprint',
    sceneNum: 1,
    durationSec: 7,
    storyKind: 'sprint_late',
    labelRu: 'Сцена 1 · Спринт опоздавшего (Крупный план)',
    labelTj: 'Саҳнаи 1 · Давиши дермонда (Нақшаи калон)',
    labelEn: 'Scene 1 · Late Sprint Close-Up',
    subtitleRu: 'Когда проспал первую пару, а декан уже в коридоре... 🏃‍♂️💨',
    subtitleTj: 'Вақте ба дарси якум дер мондӣ, декан бошад аллакай дар роҳрав... 🏃‍♂️💨',
    subtitleEn: 'When you overslept 1st period and the Dean is already in the hall... 🏃‍♂️💨',
    startPos: siteVecToWorld(-46, 2.0, 48),
    endPos: siteVecToWorld(-66.2, 1.95, 24.4),
    startTarget: siteVecToWorld(-56, 1.4, 40),
    endTarget: siteVecToWorld(-67.8, 1.42, 20.6),
    timeOfDay: 8.4,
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
      [-65.95, 0.9, 22.0],
    ],
  },
  {
    id: 'story_2_dean_assignment',
    sceneNum: 2,
    durationSec: 8,
    storyKind: 'dean_encounter',
    labelRu: 'Сцена 2 · Перехват деканом и замдекана',
    labelTj: 'Саҳнаи 2 · Вохӯрӣ бо декан ва муовин',
    labelEn: 'Scene 2 · Caught by Dean & Vice-Dean',
    subtitleRu: 'Декан и замдекана на месте: «Опоздал? Держи задание!» 📋😅',
    subtitleTj: 'Декан ва муовин дар ҷоянд: «Дер мондӣ? Ана супориш!» 📋😅',
    subtitleEn: 'Dean & Vice-Dean waiting: "Late again? Carry these files!" 📋😅',
    // Strictly inside Rectorate 1F open lobby, 1.85–2.20m directly in front of Dean & Vice-Dean at 1P eye level (0.9 + 1.65 = 2.55m)
    startPos: siteVecToWorld(-65.92, 2.55, 21.95),
    midPos: siteVecToWorld(-65.92, 2.53, 21.7),
    endPos: siteVecToWorld(-66.12, 2.55, 21.55),
    startTarget: siteVecToWorld(-65.92, 2.44, 19.75),
    midTarget: siteVecToWorld(-65.85, 2.42, 19.75),
    endTarget: siteVecToWorld(-66.65, 2.38, 19.45),
    timeOfDay: 9.1,
    inspectBuildingId: 'rectorate',
    inspectFloor: 1,
  },
  {
    id: 'story_3_elevator_breakdown',
    sceneNum: 3,
    durationSec: 9,
    storyKind: 'elevator_breakdown',
    labelRu: 'Сцена 3 · Поломка лифта изнутри',
    labelTj: 'Саҳнаи 3 · Корношоямии лифт аз дарун',
    labelEn: 'Scene 3 · Elevator Breakdown Inside Cabin',
    subtitleRu: 'Застрять в лифте с папками декана — бесценно ⚡🛗',
    subtitleTj: 'Дар лифт бо ҷузвдонҳои декан дармондан — бебаҳост ⚡🛗',
    subtitleEn: 'Getting stuck in the elevator with the Dean’s files — priceless ⚡🛗',
    startPos: siteVecToWorld(-68.08, 2.38, 12.12),
    endPos: siteVecToWorld(-68.5, 12.75, 15.8),
    startTarget: siteVecToWorld(-68.98, 2.22, 12.96),
    endTarget: siteVecToWorld(-72.5, 12.4, 17.2),
    timeOfDay: 10.2,
    inspectBuildingId: 'rectorate',
    inspectFloor: 4,
    keepFullExterior: true,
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
    labelRu: 'Сцена 4 · Потасовка на 4-м этаже',
    labelTj: 'Саҳнаи 4 · Рақобат дар ошёнаи 4',
    labelEn: 'Scene 4 · 4F Computer Lab Scuffle',
    subtitleRu: 'Битва за лучший комп на 4-м этаже (пока препод не видит) 💻😂',
    subtitleTj: 'Мубориза барои беҳтарин компютер дар ошёнаи 4 (то устод набинад) 💻😂',
    subtitleEn: 'Battle for the best 4F lab PC while the lecturer turns away 💻😂',
    // Close-up inside Lab 402 aisles (x: -87.8..-82.2, z: 15.8..18.0)
    startPos: siteVecToWorld(-82.2, 12.95, 17.85),
    midPos: siteVecToWorld(-87.8, 12.88, 18.0),
    endPos: siteVecToWorld(-82.6, 12.95, 15.8),
    startTarget: siteVecToWorld(-85.0, 12.35, 17.4),
    midTarget: siteVecToWorld(-86.6, 12.45, 16.0),
    endTarget: siteVecToWorld(-86.8, 12.55, 13.8),
    timeOfDay: 11.6,
    inspectBuildingId: 'rectorate',
    inspectFloor: 4,
  },
  {
    id: 'story_5_technopark_goal',
    sceneNum: 5,
    durationSec: 9,
    storyKind: 'tech_drone_and_goal',
    labelRu: 'Сцена 5 · Технопарк, дрон и гол',
    labelTj: 'Саҳнаи 5 · Технопарк, дрон ва гол',
    labelEn: 'Scene 5 · Technopark Drone & Championship Goal',
    subtitleRu: 'Из Технопарка — прямо в финал чемпионата ДДҲБСТ! ⚽🏆',
    subtitleTj: 'Аз Технопарк — рост ба финали чемпионати ДДҲБСТ! ⚽🏆',
    subtitleEn: 'From Technopark robotics straight to the TSULBP championship final! ⚽🏆',
    // Beat 5A: Close-up inside Technopark (hero RC remote + drone exiting open glass doorway toward stadium) -> Beat 5B: Top-corner Stadium Goal
    startPos: siteVecToWorld(51.4, 2.0, 19.6),
    midPos: siteVecToWorld(47.4, 2.35, 22.8),
    endPos: siteVecToWorld(-3.2, 1.42, -22.2),
    startTarget: siteVecToWorld(54.2, 1.72, 18.4),
    midTarget: siteVecToWorld(45.2, 2.85, 25.2),
    endTarget: siteVecToWorld(1.8, -0.35, -18.0),
    secondaryStartPos: siteVecToWorld(6.2, 1.48, -8.5),
    secondaryStartTarget: siteVecToWorld(1.8, -0.45, -15.0),
    timeOfDay: 15.6,
    splitAtU: 0.44,
    inspectBuildingId: 'east_rotunda_hall',
    inspectFloor: 1,
    openDoorsNear: [46, 0.9, 24.3],
  },
  {
    id: 'story_6_award_ceremony',
    sceneNum: 6,
    durationSec: 6,
    storyKind: 'award_ceremony_6f',
    labelRu: 'Сцена 6 · Зал 6-го этажа и купол',
    labelTj: 'Саҳнаи 6 · Толори ошёнаи 6 ва гунбаз',
    labelEn: 'Scene 6 · 6F Grand Hall & Sky Ascent',
    subtitleRu: 'Твой университет. Твоя история. 🎓✨',
    subtitleTj: 'Донишгоҳи ту. Ҳикояти ту. 🎓✨',
    subtitleEn: 'Your university. Your story. 🎓✨',
    // Beat 6A: Inside 6F Conference Hall (clapping students & trophy) -> Beat 6B: High aerial flyout over Dome & Arch
    startPos: siteVecToWorld(-99.8, 20.3, 22.0),
    midPos: siteVecToWorld(-102.6, 20.15, 19.6),
    endPos: siteVecToWorld(-42.0, 42.0, 74.0),
    startTarget: siteVecToWorld(-107.0, 19.8, 20.0),
    midTarget: siteVecToWorld(-107.2, 19.9, 20.0),
    endTarget: siteVecToWorld(-76.0, 14.0, 24.0),
    secondaryStartPos: siteVecToWorld(-83.5, 29.0, 26.0),
    secondaryStartTarget: siteVecToWorld(-86.0, 18.0, 20.0),
    timeOfDay: 17.2,
    splitAtU: 0.52,
    inspectBuildingId: 'rectorate',
    inspectFloor: 6,
    secondaryKeepFullExterior: true,
  },
  {
    id: 'story_7_drone_fpv_finale',
    sceneNum: 7,
    durationSec: 7,
    storyKind: 'drone_fpv_finale',
    labelRu: 'Сцена 7 · Финал на закате и обращение автора',
    labelTj: 'Саҳнаи 7 · Анҷоми шомгоҳӣ ва паёми муаллиф',
    labelEn: 'Scene 7 · Sunset Finale & v1.0 Message',
    subtitleRu:
      'ЭТО ТОЛЬКО 1-Я ВЕРСИЯ (v1.0). ВПЕРЕДИ ЕЩЁ ДОЛГИЙ ПУТЬ ДО ПОЛНОГО РЕАЛИЗМА — НАБЕРИТЕСЬ ТЕРПЕНИЯ, ДАЛЬШЕ БУДЕТ ЕЩЁ КРУЧЕ! 🔥 ЗАХОДИТЕ, ТЕСТИРУЙТЕ И ПИШИТЕ ОТЗЫВЫ!',
    subtitleTj:
      'ИН ТАНҲО ВЕРСИЯИ 1-УМ (v1.0) АСТ. ДАР ПЕШ РОҲИ ДАРОЗ ТО ВОҚЕИЯТИ ПУРРА — САБР КУНЕД, БОЗ ҲАМ ЗӮРТАР МЕШАВАД! 🔥 ВОРИД ШАВЕД, САНҶЕД ВА ФИКРИ ХУДРО НАВИСЕД!',
    subtitleEn:
      'THIS IS ONLY VERSION 1.0 (v1.0). A LONG ROAD AHEAD TO FULL REALISM — STAY PATIENT, IT GETS EVEN BETTER! 🔥 JUMP IN, EXPLORE AND SHARE YOUR FEEDBACK!',
    startPos: siteVecToWorld(-48.0, 9.5, 58.0),
    midPos: siteVecToWorld(-62.0, 7.2, 46.0),
    endPos: siteVecToWorld(-46.0, 14.5, 68.0),
    startTarget: siteVecToWorld(-82.0, 9.5, 22.0),
    midTarget: siteVecToWorld(-78.0, 8.2, 24.0),
    endTarget: siteVecToWorld(-84.0, 11.5, 20.0),
    timeOfDay: 18.2,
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
