import type { CameraPreset, CampusBuildingMeta } from '../types/campus';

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

export const CAMPUS_BUILDINGS: CampusBuildingMeta[] = [
  {
    id: 'rectorate',
    code: 'B1',
    nameTj: 'Бинои асосӣ (Ректорат)',
    nameRu: 'Главный корпус (Ректорат)',
    nameEn: 'Main Academic Building (7 Floors)',
    category: 'Administration & Faculties',
    stories: 7,
    enterable: true,
    departmentsTj: [
      'Раёсати донишгоҳ (Ректорат)',
      'Факултети ҳуқуқшиносӣ',
      'Факултети бизнес ва идоракунӣ',
      'Толорҳо ва синфхонаҳои ошёнаи якум',
    ],
    departmentsRu: [
      'Ректорат и администрация (7 этажей)',
      'Юридический факультет',
      'Факультет бизнеса и управления',
      'Вестибюль, лестница и аудитории 1-го этажа',
    ],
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
    code: 'K2',
    nameTj: 'Бинои таълимии 2-юм',
    nameRu: '2-й учебный корпус',
    nameEn: '2nd Academic Building (4 Floors)',
    category: 'Faculties & Lecture Halls',
    stories: 4,
    enterable: true,
    departmentsTj: [
      'Факултети молия',
      'Факултети баҳисобгирӣ ва андоз',
      'Факултети сиёсатшиносӣ ва муносибатҳои байналхалқӣ',
    ],
    departmentsRu: [
      'Финансовый факультет (4 этажа)',
      'Факультет учёта и налогообложения',
      'Факультет политологии и международных отношений',
    ],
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
    code: 'K5',
    nameTj: 'Бинои 5-ум (Толори варзишӣ)',
    nameRu: '5-й корпус (Спортивно-учебный зал)',
    nameEn: '5th Academic & Sports Hall (2 Floors)',
    category: 'Sports & Academic Complex',
    stories: 2,
    enterable: true,
    departmentsTj: [
      'Бинои таълимии 5-ум',
      'Толори варзишии пӯшида',
      'Кафедраи тарбияи ҷисмонӣ',
    ],
    departmentsRu: [
      '5-й корпус (2 этажа)',
      'Крытый спортивный зал',
      'Кафедра физического воспитания',
    ],
    descriptionEn:
      'Two-story sports and academic hall directly east of the stadium featuring tall arched and rectangular gym windows, standing-seam red metal roof, rounded southern rotunda end, and an enterable indoor sports court and lobby.',
    ...makeBuildingCoords(44, -12),
    cameraView: {
      position: siteVecToWorld(82, 30, 32),
      target: siteVecToWorld(44, 5, -12),
    },
    searchQuery:
      'TSULBP 5th building sports hall Khujand 5 корпус ДДҲБСТ Толори варзишӣ',
    accentColor: '#9E2A22',
  },
  {
    id: 'east_rotunda_hall',
    code: 'LIB',
    nameTj: 'Китобхона',
    nameRu: 'Библиотека',
    nameEn: 'TSULBP Scientific Library (1 Floor)',
    category: 'Library & Reading Hall',
    stories: 1,
    enterable: true,
    departmentsTj: [
      'Китобхонаи илмӣ ва электронӣ',
      'Толори хониши равшани панорамӣ',
      'Фонди китобҳои таълимӣ ва илмӣ',
    ],
    departmentsRu: [
      'Научная и электронная библиотека (1 этаж)',
      'Читальный зал с панорамными окнами',
      'Фонд учебной и научной литературы',
    ],
    descriptionEn:
      'Single-story architectural library on the eastern terrace with wide panoramic windows, white colonnade pillars, clean pitched roof, and an enterable reading hall stocked with wooden bookshelves, reading tables, and study lamps.',
    ...makeBuildingCoords(46, 19),
    cameraView: {
      position: siteVecToWorld(74, 22, 54),
      target: siteVecToWorld(46, 3, 19),
    },
    searchQuery:
      'TSULBP Khujand scientific library Китобхонаи ДДҲБСТ reading hall',
    accentColor: '#C0392B',
  },
  {
    id: 'main_gate',
    code: 'G1',
    nameTj: 'Дарвозаи марказӣ ва фаввора',
    nameRu: 'Главные ворота и фонтан',
    nameEn: 'Monumental Main Gate & Reflecting Pool',
    category: 'Ceremonial Entrance',
    stories: 1,
    departmentsTj: [
      'Даромадгоҳи марказӣ аз хиёбони Тошканд',
      'Майдони фаввораи сеҳавза',
      'Нишони давлатии Ҷумҳурии Тоҷикистон',
    ],
    departmentsRu: [
      'Центральный парадный вход с просп. Ташкентский',
      'Трёхсекционный голубой фонтан и сад',
      'Трёхарочный портал с кованой оградой',
    ],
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
    code: 'ST',
    nameTj: 'Варзишгоҳи ДДҲБСТ',
    nameRu: 'Стадион ТГУ',
    nameEn: 'TSULBP Sunken Stadium',
    category: 'Athletics & Recreation',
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
    code: 'SQ',
    nameTj: 'Боғи донишгоҳ ва дарвозаи дуюм',
    nameRu: 'Университетский сквер и малая арка',
    nameEn: 'Central Promenade & Park Quadrants',
    category: 'Landscape & Promenade',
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
  {
    id: 'south_stadium_pavilion',
    code: 'TP',
    nameTj: 'Парки технологии ДДҲБСТ',
    nameRu: 'Технопарк ДДҲБСТ',
    nameEn: 'TSULBP Technopark (1 Floor)',
    category: 'Innovation & Technology',
    stories: 1,
    departmentsTj: [
      'Парки технологии донишгоҳ',
      'Инкубатори тиҷоратӣ ва стартапҳо',
      'Лабораторияҳои рақамӣ ва IT',
    ],
    departmentsRu: [
      'Технологический парк ДДҲБСТ (1 этаж)',
      'Бизнес-инкубатор и стартапы',
      'Цифровые и IT-лаборатории',
    ],
    descriptionEn:
      'Single-story innovation pavilion and administrative annex in the north academic zone with clean glass doors, framed windows, and standing-seam roof trim.',
    ...makeBuildingCoords(46, -94),
    cameraView: {
      position: siteVecToWorld(78, 26, -54),
      target: siteVecToWorld(46, 3, -94),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics Technopark Технопарк ДДҲБСТ Парки технологии Khujand',
    accentColor: '#C0392B',
  },
  {
    id: 'sports_hall',
    code: 'AX',
    nameTj: 'Бинои ёрирасони ғарбӣ',
    nameRu: 'Западный одноэтажный корпус',
    nameEn: 'West Single-Story Academic Annex (1 Floor)',
    category: 'Academic & Support',
    stories: 1,
    departmentsTj: [
      'Синфхонаҳои амалӣ ва озмоишгоҳҳо',
      'Маркази хизматрасонии донишҷӯён',
    ],
    departmentsRu: [
      'Практические аудитории и лаборатории (1 этаж)',
      'Центр обслуживания студентов',
    ],
    descriptionEn:
      'Single-story beige building with a standing-seam red pitched roof, crisp doors, framed windows, and stone plinth directly north of the Main Academic Building.',
    ...makeBuildingCoords(-82, -18),
    cameraView: {
      position: siteVecToWorld(-56, 26, 20),
      target: siteVecToWorld(-82, 3, -18),
    },
    searchQuery: 'TSULBP Khujand campus west annex building',
    accentColor: '#9E2A22',
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview (Blueprint View)',
    shortLabel: 'Overview',
    position: siteVecToWorld(2, 138, 212),
    target: siteVecToWorld(2, 4, -8),
  },
  {
    id: 'main_gate',
    label: 'Main Gate & Gardens',
    shortLabel: 'Main Gate',
    position: siteVecToWorld(-66, 26, 152),
    target: siteVecToWorld(-76, 5, 76),
  },
  {
    id: 'rectorate',
    label: 'Main Building (7 Floors)',
    shortLabel: 'Main Bldg',
    position: siteVecToWorld(-54, 38, 88),
    target: siteVecToWorld(-84, 11, 22),
  },
  {
    id: 'stadium',
    label: 'Sunken Stadium & Park',
    shortLabel: 'Stadium',
    position: siteVecToWorld(8, 52, 64),
    target: siteVecToWorld(4, 0, -8),
  },
  {
    id: 'academic',
    label: '2nd & 5th Buildings (East)',
    shortLabel: 'East Complex',
    position: siteVecToWorld(78, 38, 8),
    target: siteVecToWorld(42, 7, -46),
  },
  {
    id: 'topdown',
    label: 'Top-Down Plan',
    shortLabel: 'Plan',
    position: siteVecToWorld(0, 285, 16),
    target: siteVecToWorld(0, 0, -4),
  },
];
