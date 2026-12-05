import type {
  AutoTourStop,
  CameraPreset,
  CampusBuildingMeta,
} from '../types/campus';

/**
 * Geographic origin of the TSULBP (ДДҲБСТ) campus in Khujand, 17th Microdistrict
 */
export const CAMPUS_ORIGIN = {
  lat: 40.3125,
  lng: 69.6225,
} as const;

const METERS_PER_DEG_LAT = 111320;
const METERS_PER_DEG_LNG =
  111320 * Math.cos((CAMPUS_ORIGIN.lat * Math.PI) / 180);

/**
 * Convert WGS84 lat/lng to world Three.js meters:
 * +X = East, -X = West
 * -Z = North (toward Mogoltau mountains), +Z = South (toward Tashkent Ave)
 */
export function latLonToLocal(lat: number, lng: number): [number, number] {
  const x = (lng - CAMPUS_ORIGIN.lng) * METERS_PER_DEG_LNG;
  const z = -(lat - CAMPUS_ORIGIN.lat) * METERS_PER_DEG_LAT;
  return [x, z];
}

export function localToLatLon(x: number, z: number): { lat: number; lng: number } {
  const lat = CAMPUS_ORIGIN.lat - z / METERS_PER_DEG_LAT;
  const lng = CAMPUS_ORIGIN.lng + x / METERS_PER_DEG_LNG;
  return { lat, lng };
}

/** Campus rotation alignment (~8.3 deg CCW) */
export const CAMPUS_TILT_RAD = 0.145;

/**
 * Transform site-local [sx, sz] coordinates inside `campusSiteGroup` into world [x, z].
 */
export function siteToWorld(sx: number, sz: number): [number, number] {
  const cos = Math.cos(CAMPUS_TILT_RAD);
  const sin = Math.sin(CAMPUS_TILT_RAD);
  return [sx * cos + sz * sin, -sx * sin + sz * cos];
}

export function worldToSite(wx: number, wz: number): [number, number] {
  const cos = Math.cos(CAMPUS_TILT_RAD);
  const sin = Math.sin(CAMPUS_TILT_RAD);
  return [wx * cos - wz * sin, wx * sin + wz * cos];
}

export function siteVecToWorld(
  sx: number,
  sy: number,
  sz: number
): [number, number, number] {
  const [wx, wz] = siteToWorld(sx, sz);
  return [wx, sy, wz];
}

function makeBuildingCoords(sx: number, sz: number) {
  const localPos = siteToWorld(sx, sz);
  const geo = localToLatLon(localPos[0], localPos[1]);
  return { localPos, lat: geo.lat, lng: geo.lng };
}

export const BUILDING_SHARE_SLUGS: Record<string, string> = {
  rectorate: 'main',
  northeast_main_hall: 'building2',
  building_5_new: 'library',
  east_rotunda_hall: 'technopark',
  south_stadium_pavilion: 'building5',
  sports_gym: 'sports',
  main_gate: 'gate',
  stadium: 'stadium',
  green_square: 'park',
};

const SLUG_TO_BUILDING_ID: Record<string, string> = {
  main: 'rectorate',
  rectorate: 'rectorate',
  b1: 'rectorate',
  building2: 'northeast_main_hall',
  k2: 'northeast_main_hall',
  northeast_main_hall: 'northeast_main_hall',
  library: 'building_5_new',
  bib: 'building_5_new',
  building_5_new: 'building_5_new',
  technopark: 'east_rotunda_hall',
  tp: 'east_rotunda_hall',
  east_rotunda_hall: 'east_rotunda_hall',
  building5: 'south_stadium_pavilion',
  k5: 'south_stadium_pavilion',
  south_stadium_pavilion: 'south_stadium_pavilion',
  sports: 'sports_gym',
  sport: 'sports_gym',
  sports_gym: 'sports_gym',
  gate: 'main_gate',
  main_gate: 'main_gate',
  stadium: 'stadium',
  park: 'green_square',
  green_square: 'green_square',
};

export function getBuildingShareSlug(buildingId: string): string {
  return BUILDING_SHARE_SLUGS[buildingId] ?? buildingId;
}

export function resolveBuildingIdFromSlug(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return SLUG_TO_BUILDING_ID[raw.trim().toLowerCase()] ?? null;
}

export const CAMPUS_BUILDINGS: CampusBuildingMeta[] = [
  {
    id: 'rectorate',
    code: 'B1',
    nameTj: 'Бинои асосӣ (Ректорат)',
    nameRu: 'Главный корпус (Ректорат)',
    nameEn: 'Main Academic Building (7 Floors)',
    categoryTj: 'Раёсат ва факултетҳо',
    categoryRu: 'Ректорат и факультеты',
    stories: 7,
    enterable: true,
    departmentsTj: [
      'Раёсати донишгоҳ (Ректорат)',
      'Факултети ҳуқуқшиносӣ',
      'Факултети бизнес ва идоракунӣ',
      'Толори маҷлис, вестибюл ва синфхонаҳои ошёнаи 1-ум',
    ],
    departmentsRu: [
      'Ректорат и администрация (7 этажей)',
      'Юридический факультет',
      'Факультет бизнеса и управления',
      'Вестибюль, лестница и аудитории 1-го этажа',
    ],
    descriptionTj:
      'Бинои 7-ошёнаи марказии донишгоҳ бо сутунҳои меъморӣ, тирезаҳои оинадор, навиштаҷоти бомпӯш, Парчами давлатӣ ва ошёнаи якуми кушода барои воридшавӣ.',
    descriptionRu:
      'Семиэтажный главный учебно-административный корпус с вертикальными пилястрами, портиком с колоннами, вывеской на парапете, Государственным флагом и открытым вестибюлем с аудиториями.',
    descriptionEn:
      'Seven-story flagship travertine-beige academic and administrative block with vertical pilasters, recessed reflective windows, rooftop Tajik signage, waving national flag, curved columned portico, and an enterable ground-floor marble lobby with reception, staircase, and furnished auditoriums.',
    ...makeBuildingCoords(-86, 20),
    cameraView: {
      position: siteVecToWorld(-56, 38, 88),
      target: siteVecToWorld(-84, 11, 22),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics main rectorate building 17th microdistrict Khujand Law faculty Business Management',
    accentColor: '#E4BD6B',
  },
  {
    id: 'northeast_main_hall',
    code: 'К2',
    nameTj: 'Бинои таълимии 2-юм',
    nameRu: '2-й учебный корпус',
    nameEn: '2nd Academic Building (4 Floors)',
    categoryTj: 'Факултетҳо ва лексияҳо',
    categoryRu: 'Факультеты и поточные аудитории',
    stories: 4,
    enterable: true,
    departmentsTj: [
      'Факултети молия (4 ошёна)',
      'Факултети баҳисобгирӣ ва андоз',
      'Факултети сиёсатшиносӣ ва муносибатҳои байналхалқӣ',
      'Факултети технологияҳои инноватсионӣ ва баҳисобгирӣ',
    ],
    departmentsRu: [
      'Финансовый факультет (4 этажа)',
      'Факультет учёта и налогообложения',
      'Факультет политологии и международных отношений',
      'Факультет инновационных технологий и бухгалтерии',
    ],
    descriptionTj:
      'Маҷмааи таълимии 4-ошёна дар қисмати шимолу шарқӣ бо ротондаи шишагин, зинапояи даромадгоҳ ва толорҳои лексионӣ.',
    descriptionRu:
      'Четырёхэтажный учебный комплекс в северо-восточной части кампуса с парадным крыльцом, восточной ротондой и просторными поточными аудиториями.',
    descriptionEn:
      'Four-story travertine-beige academic complex in the northeast sector featuring pitched roof, detailed framed windows, projecting front-right wing, eastern bay, and an enterable ground-floor lobby with corridors and furnished lecture halls.',
    ...makeBuildingCoords(40, -64),
    cameraView: {
      position: siteVecToWorld(74, 38, -8),
      target: siteVecToWorld(40, 8, -64),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics Faculty of Finance Accounting Tax Politics International Relations',
    accentColor: '#D6AE5A',
  },
  {
    id: 'building_5_new',
    code: 'БИБ',
    nameTj: 'Китобхона',
    nameRu: 'Библиотека',
    nameEn: 'TSULBP Scientific Library (2 Floors)',
    categoryTj: 'Китобхона ва толори хониш',
    categoryRu: 'Библиотека и читальные залы',
    stories: 2,
    enterable: true,
    departmentsTj: [
      'Китобхонаи илмӣ ва электронӣ (2 ошёна)',
      'Толорҳои хониш ва фонди китобҳо',
      'Ротондаи шишагии хониш',
    ],
    departmentsRu: [
      'Научная и электронная библиотека (2 этажа)',
      'Читальные залы и книгохранилище',
      'Панорамный читальный зал в ротонде',
    ],
    descriptionTj:
      'Бинои дуошёнаи Китобхонаи илмии ДДҲБСТ дар канори шарқии варзишгоҳ бо рафҳои китоб, мизҳои мутолиа, чароғҳои сабз ва лавҳаи номӣ.',
    descriptionRu:
      'Двухэтажная научная библиотека ТГУПБП с читальным залом, книжными стеллажами, лампами для чтения, южной стеклянной ротондой и открытым входом.',
    descriptionEn:
      'Two-story TSULBP Scientific Library directly east of the stadium featuring tall arched windows, red standing-seam roof, rounded southern reading rotunda, library signage, and enterable reading halls with bookshelves and study tables.',
    ...makeBuildingCoords(44, -12),
    cameraView: {
      position: siteVecToWorld(80, 28, 28),
      target: siteVecToWorld(44, 5, -12),
    },
    searchQuery:
      'TSULBP Khujand scientific library Китобхонаи ДДҲБСТ Библиотека ТГУПБП reading hall',
    accentColor: '#9E2A22',
  },
  {
    id: 'east_rotunda_hall',
    code: 'ТП',
    nameTj: 'Парки технологии ДДҲБСТ',
    nameRu: 'Технопарк ДДҲБСТ',
    nameEn: 'TSULBP Technopark & Innovation Hub (1 Floor)',
    categoryTj: 'Инноватсия ва технологияҳои рақамӣ',
    categoryRu: 'Инновации и IT-лаборатории',
    stories: 1,
    enterable: true,
    departmentsTj: [
      'Парки технологии донишгоҳ',
      'Синфхонаҳои компютерӣ ва лабораторияи IT',
      'Инкубатори стартапҳо ва тарроҳии веб',
    ],
    departmentsRu: [
      'Технологический парк ТГУПБП',
      'Компьютерные классы и IT-лаборатории',
      'Стартап-инкубатор и центр веб-разработки',
    ],
    descriptionTj:
      'Маркази муосири инноватсионии шишагӣ бо сутунҳои сафед, лавҳаи Технопарк, синфхонаҳои компютерӣ ва толори лоиҳаҳои стартапӣ.',
    descriptionRu:
      'Современный павильон Технопарка с панорамным остеклением, технологической вывеской, компьютерными лабораториями и пространством для стартап-проектов.',
    descriptionEn:
      'Single-story glass innovation pavilion on the eastern terrace featuring modern Technopark signage, white colonnade pillars, and an enterable tech hub with computer lab workstations, collaboration zone, and digital displays.',
    ...makeBuildingCoords(46, 19),
    cameraView: {
      position: siteVecToWorld(74, 22, 54),
      target: siteVecToWorld(46, 3, 19),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics Technopark Технопарк ДДҲБСТ Парки технологии Khujand',
    accentColor: '#0284C7',
  },
  {
    id: 'south_stadium_pavilion',
    code: 'К5',
    nameTj: 'Бинои 5-ум',
    nameRu: '5-й корпус',
    nameEn: '5th Academic Building (2 Floors)',
    categoryTj: 'Бинои таълимӣ ва кафедраҳо',
    categoryRu: 'Учебный корпус и кафедры',
    stories: 2,
    enterable: true,
    departmentsTj: [
      'Синфхонаҳои таълимии ошёнаҳои 1 ва 2',
      'Утоқҳои омӯзгорон ва кафедраҳо',
      'Маъмурияти бинои 5-ум',
    ],
    departmentsRu: [
      'Учебные аудитории (2 этажа)',
      'Кафедры и преподавательские кабинеты',
      'Учебный центр и семинарские залы',
    ],
    descriptionTj:
      'Бинои таълимии дуошёнаи 5-ум дар қисмати шимолу шарқии кампус бо даромадгоҳи кушода, вестибюл ва синфхонаҳои муҷаҳҳаз.',
    descriptionRu:
      'Двухэтажный 5-й учебный корпус в северо-восточном секторе кампуса с академическими аудиториями, кафедральными кабинетами и открытым первым этажом.',
    descriptionEn:
      'Two-story 5th Academic Building in the northeast academic zone featuring white pilasters, red pitched roof, and an enterable ground floor with lobby, staircase, and furnished classrooms.',
    ...makeBuildingCoords(46, -94),
    cameraView: {
      position: siteVecToWorld(78, 28, -56),
      target: siteVecToWorld(46, 5, -94),
    },
    searchQuery:
      'TSULBP 5th academic building Khujand 5-й корпус ДДҲБСТ Бинои 5-ум',
    accentColor: '#C0392B',
  },
  {
    id: 'sports_gym',
    code: 'СЗ',
    nameTj: 'Толори варзишӣ (Спортзал)',
    nameRu: 'Спортзал',
    nameEn: 'Sports Hall & Gymnasium (2 Floors)',
    categoryTj: 'Варзиш ва тарбияи ҷисмонӣ',
    categoryRu: 'Спорт и физическое воспитание',
    stories: 2,
    enterable: true,
    departmentsTj: [
      'Майдони баскетбол ва волейболи пӯшида',
      'Кафедраи тарбияи ҷисмонӣ',
      'Толори мусобиқаҳои донишҷӯён',
    ],
    departmentsRu: [
      'Крытая площадка для баскетбола и волейбола',
      'Кафедра физического воспитания',
      'Зал студенческих соревнований',
    ],
    descriptionTj:
      'Толори варзишии дуошёна дар паҳлуи бинои 5-ум бо тирезаҳои панорамӣ, майдони баскетбол ва волейбол, сабадҳо ва тӯри варзишӣ.',
    descriptionRu:
      'Двухэтажный спортивный зал рядом с 5-м корпусом с панорамными окнами, сквозь которые видна игровая площадка для баскетбола и волейбола с разметкой и кольцами.',
    descriptionEn:
      'Matching two-story twin gymnasium next to the 5th Academic Building with tall panoramic windows revealing an indoor basketball and volleyball court, hoops, net, and spectator benches.',
    ...makeBuildingCoords(19, -94),
    cameraView: {
      position: siteVecToWorld(28, 26, -54),
      target: siteVecToWorld(19, 5, -94),
    },
    searchQuery:
      'TSULBP sports hall gymnasium Khujand Спортзал ДДҲБСТ Толори варзишӣ',
    accentColor: '#B91C1C',
  },
  {
    id: 'main_gate',
    code: 'Д1',
    nameTj: 'Дарвозаи марказӣ ва фаввора',
    nameRu: 'Главные ворота и фонтан',
    nameEn: 'Monumental Main Gate & Reflecting Pool',
    categoryTj: 'Даромадгоҳи тантанавӣ',
    categoryRu: 'Парадный вход и площадь',
    stories: 1,
    departmentsTj: [
      'Даромадгоҳи марказӣ аз хиёбони Тошканд',
      'Майдони фаввораи сеҳавза',
      'Парчамҳои давлатии Ҷумҳурии Тоҷикистон',
    ],
    departmentsRu: [
      'Центральный парадный вход с просп. Ташкентский',
      'Трёхсекционный голубой фонтан и сад',
      'Трёхарочный портал с кованой оградой',
    ],
    descriptionTj:
      'Дарвозаи сетоқаи зардранг дар соҳили хиёбони Тошканд бо панҷараҳои оҳанин, боғҳои сабз ва ҳавзи сеқисматаи фаввора.',
    descriptionRu:
      'Монументальный трёхарочный парадный портал вдоль проспекта Ташкентский с кованой оградой, зелёными скверами и трёхсекционным фонтаном.',
    descriptionEn:
      'Monumental yellow-ochre triple-arched portal along Tashkent Avenue with wrought-iron fencing, ceremonial flags, twin landscaped garden blocks, and the three-basin blue reflecting pool.',
    ...makeBuildingCoords(-76, 98),
    cameraView: {
      position: siteVecToWorld(-68, 28, 154),
      target: siteVecToWorld(-76, 5, 76),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics Khujand Tashkent Avenue main entrance campus',
    accentColor: '#D9822B',
  },
  {
    id: 'stadium',
    code: 'СТ',
    nameTj: 'Варзишгоҳи ДДҲБСТ',
    nameRu: 'Стадион ТГУПБП',
    nameEn: 'TSULBP Sunken Stadium',
    categoryTj: 'Варзишгоҳи марказӣ',
    categoryRu: 'Спортивный комплекс',
    stories: 1,
    departmentsTj: [
      'Майдони футболи стандартӣ дар ҳавзаи паст',
      'Нишебиҳои сабз ва зинапояҳои бетонӣ',
      'Роҳрави дави варзишӣ',
    ],
    departmentsRu: [
      'Футбольное поле в углублённой чаше',
      'Зелёные откосы и бетонные лестницы',
      'Круговая беговая дорожка',
    ],
    descriptionTj:
      'Варзишгоҳи марказии донишгоҳ дар ҳавзаи табиии паст бо майдони сабзи футбол, роҳрави дав ва зинапояҳои сангӣ.',
    descriptionRu:
      'Центральный футбольный стадион в углублённой чаше с зелёными откосами, круговой беговой дорожкой и парадной лестницей со стороны аллеи.',
    descriptionEn:
      'Central football stadium recessed inside a sunken bowl surrounded by sloped green embankments, concrete stairs descending from the main campus level, a multi-lane running track, and crisp white regulation pitch markings.',
    ...makeBuildingCoords(2, -10),
    cameraView: {
      position: siteVecToWorld(4, 54, 62),
      target: siteVecToWorld(2, 0, -10),
    },
    searchQuery:
      'TSULBP stadium Khujand Стадион ТГУ Худжанд sports facilities',
    accentColor: '#2F7D44',
  },
  {
    id: 'green_square',
    code: 'СК',
    nameTj: 'Боғи донишгоҳ ва дарвозаи дуюм',
    nameRu: 'Университетский сквер и аллея',
    nameEn: 'Central Promenade & Park Quadrants',
    categoryTj: 'Боғ ва гулгашти марказӣ',
    categoryRu: 'Парковая зона и аллея',
    stories: 1,
    departmentsTj: [
      'Боғи сабзи марказӣ (чор қисмати санавбарзор)',
      'Гулгашти марказии брусчатка',
      'Дарвозаи дуюм ба сӯи варзишгоҳ',
    ],
    departmentsRu: [
      'Центральный сквер (четыре парковых сектора)',
      'Центральная пешеходная аллея с брусчаткой',
      'Вторая входная арка к стадиону',
    ],
    descriptionTj:
      'Боғи мутаносиби донишгоҳ бо дарахтони санавбару арча, нишастгоҳҳо, чароғакҳо ва гулгашти васеи сӯи варзишгоҳ.',
    descriptionRu:
      'Симметричный университетский сквер перед стадионом с хвойными аллеями, скамейками, фонарями и широким бульваром к малой входной арке.',
    descriptionEn:
      'Symmetrical central park below the stadium featuring four conifer-lined green quadrants, wooden benches, classic lampposts, a wide interlocking paving promenade, and the secondary archway leading to the stadium stairs.',
    ...makeBuildingCoords(11, 66),
    cameraView: {
      position: siteVecToWorld(16, 34, 134),
      target: siteVecToWorld(11, 3, 58),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics Khujand campus park Tashkent Avenue',
    accentColor: '#4B8F52',
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    labelRu: 'Общий обзор кампуса',
    labelTj: 'Намои умумии донишгоҳ',
    shortLabelRu: 'Обзор',
    shortLabelTj: 'Умумӣ',
    position: siteVecToWorld(2, 138, 212),
    target: siteVecToWorld(2, 4, -8),
  },
  {
    id: 'main_gate',
    labelRu: 'Главные ворота и фонтан',
    labelTj: 'Дарвозаи марказӣ ва фаввора',
    shortLabelRu: 'Ворота',
    shortLabelTj: 'Дарвоза',
    position: siteVecToWorld(-66, 26, 152),
    target: siteVecToWorld(-76, 5, 76),
  },
  {
    id: 'rectorate',
    labelRu: 'Главный корпус (7 этажей)',
    labelTj: 'Бинои асосӣ (7 ошёна)',
    shortLabelRu: 'Главный',
    shortLabelTj: 'Асосӣ',
    position: siteVecToWorld(-54, 38, 88),
    target: siteVecToWorld(-84, 11, 22),
  },
  {
    id: 'stadium',
    labelRu: 'Стадион и сквер',
    labelTj: 'Варзишгоҳ ва боғ',
    shortLabelRu: 'Стадион',
    shortLabelTj: 'Варзишгоҳ',
    position: siteVecToWorld(8, 52, 64),
    target: siteVecToWorld(4, 0, -8),
  },
  {
    id: 'academic',
    labelRu: 'Технопарк, Библиотека и корпуса',
    labelTj: 'Технопарк, Китобхона ва биноҳо',
    shortLabelRu: 'Корпуса',
    shortLabelTj: 'Биноҳо',
    position: siteVecToWorld(82, 40, -14),
    target: siteVecToWorld(38, 6, -56),
  },
  {
    id: 'topdown',
    labelRu: 'План кампуса сверху',
    labelTj: 'Нақшаи болоии кампус',
    shortLabelRu: 'План',
    shortLabelTj: 'Нақша',
    position: siteVecToWorld(0, 285, 16),
    target: siteVecToWorld(0, 0, -4),
  },
];

export const AUTO_TOUR_STOPS: AutoTourStop[] = [
  {
    id: 'tour_overview',
    titleRu: 'Панорама кампуса ТГУПБП (ДДҲБСТ)',
    titleTj: 'Манзараи умумии шаҳраки ДДҲБСТ',
    subtitleRu:
      '17-й микрорайон г. Худжанд · проспект Ташкентский на фоне гор Моголтау',
    subtitleTj:
      'Маҳаллаи 17-уми ш. Хуҷанд · хиёбони Тошканд дар доманаи кӯҳҳои Мӯғул',
    position: siteVecToWorld(18, 134, 210),
    target: siteVecToWorld(0, 6, -12),
  },
  {
    id: 'tour_gate',
    titleRu: 'Главные ворота и фонтанный ансамбль',
    titleTj: 'Дарвозаи марказӣ ва майдони фаввора',
    subtitleRu:
      'Трёхарочный парадный вход со стороны проспекта Ташкентский и трёхсекционный бассейн',
    subtitleTj:
      'Даромадгоҳи тантанавӣ аз хиёбони Тошканд ва ҳавзи сеқисматаи фаввора',
    position: siteVecToWorld(-62, 22, 132),
    target: siteVecToWorld(-76, 6, 70),
  },
  {
    id: 'tour_main',
    titleRu: 'Главный учебный корпус (7 этажей)',
    titleTj: 'Бинои асосии таълимӣ (7 ошёна)',
    subtitleRu:
      'Ректорат, юридический факультет, факультет бизнеса и открытый мраморный вестибюль',
    subtitleTj:
      'Раёсати донишгоҳ, факултетҳои ҳуқуқшиносӣ ва бизнес бо вестибюли кушода',
    position: siteVecToWorld(-52, 28, 72),
    target: siteVecToWorld(-86, 12, 20),
  },
  {
    id: 'tour_stadium',
    titleRu: 'Центральный стадион и университетская аллея',
    titleTj: 'Варзишгоҳи марказӣ ва гулгашти донишгоҳ',
    subtitleRu:
      'Углублённая зелёная чаша стадиона с беговой дорожкой и парадной аллеей сквера',
    subtitleTj:
      'Майдони футболи ҳавзаи паст, роҳрави дав ва боғи хвойнии донишгоҳ',
    position: siteVecToWorld(12, 42, 74),
    target: siteVecToWorld(4, 1, -8),
  },
  {
    id: 'tour_tech_lib',
    titleRu: 'Технопарк и Научная библиотека',
    titleTj: 'Парки технологӣ ва Китобхонаи илмӣ',
    subtitleRu:
      'Стеклянный IT-павильон Технопарка на террасе и двухэтажная Библиотека с ротондой',
    subtitleTj:
      'Маркази инноватсионӣ ва компютерии Технопарк ва бинои дуошёнаи Китобхона',
    position: siteVecToWorld(78, 22, 34),
    target: siteVecToWorld(44, 5, 2),
  },
  {
    id: 'tour_north_east',
    titleRu: '5-й корпус, Спортзал и 2-й учебный корпус',
    titleTj: 'Бинои 5-ум, Толори варзишӣ ва Бинои 2-юм',
    subtitleRu:
      'Северо-восточный академический кластер с крытым баскетбольно-волейбольным залом',
    subtitleTj:
      'Маҷмааи таълимии шимолу шарқӣ бо толори варзишии баскетбол ва волейбол',
    position: siteVecToWorld(72, 32, -48),
    target: siteVecToWorld(34, 6, -78),
  },
];
