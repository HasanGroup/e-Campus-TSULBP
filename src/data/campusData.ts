import type {
  CameraPreset,
  CampusBuildingMeta,
  OsmDataset,
  OsmPolygon,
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

/** Campus rotation alignment matching satellite imagery & Tashkent Ave (~8.3 deg CCW) */
export const CAMPUS_TILT_RAD = 0.145;

/**
 * Transform site-local [sx, sz] coordinates inside `campusSiteGroup` (where
 * everything is locked onto a crisp orthogonal blueprint grid) into world [x, z].
 */
export function siteToWorld(sx: number, sz: number): [number, number] {
  const cos = Math.cos(CAMPUS_TILT_RAD);
  const sin = Math.sin(CAMPUS_TILT_RAD);
  return [sx * cos + sz * sin, -sx * sin + sz * cos];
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
    nameEn: 'Main Academic Building (Rectorate)',
    category: 'Administration & Faculties',
    stories: 6,
    departmentsTj: [
      'Раёсати донишгоҳ (Ректорат)',
      'Факултети ҳуқуқшиносӣ',
      'Факултети бизнес ва идоракунӣ',
      'Толори конфронси асосӣ',
    ],
    departmentsRu: [
      'Ректорат и администрация',
      'Юридический факультет',
      'Факультет бизнеса и управления',
      'Главный конференц-зал',
    ],
    descriptionEn:
      'Six-story travertine-beige flagship administrative and academic block with glass facade bays, white cornices, rooftop parapet signage, waving Tajikistan flag, curved columned portico, and wide tiered entrance steps facing the 3-basin reflecting pool.',
    ...makeBuildingCoords(-86, 20),
    cameraView: {
      position: siteVecToWorld(-58, 36, 86),
      target: siteVecToWorld(-84, 9, 24),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics main rectorate building 17th microdistrict Khujand Law faculty Business Management',
    accentColor: '#E4BD6B',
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
      'Monumental yellow-ochre triple-arched portal along the southwest campus border with wrought-iron fencing, ceremonial flags, twin symmetrical landscaped garden quadrants, and the three-basin blue reflecting pool.',
    ...makeBuildingCoords(-76, 98),
    cameraView: {
      position: siteVecToWorld(-68, 28, 152),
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
    nameEn: 'TSULBP University Stadium',
    category: 'Athletics & Recreation',
    stories: 1,
    departmentsTj: [
      'Кафедраи тарбияи ҷисмонӣ',
      'Майдони футболи стандартӣ',
      'Роҳрави дави варзишӣ',
    ],
    departmentsRu: [
      'Кафедра физического воспитания',
      'Футбольное поле с разметкой',
      'Беговая дорожка и трибуны',
    ],
    descriptionEn:
      'Central sunken/bordered rectangular football stadium with crisp white pitch markings, center circle, rounded multi-lane running track, and sloped concrete retaining wall with tiered steps down to the promenade.',
    ...makeBuildingCoords(2, -10),
    cameraView: {
      position: siteVecToWorld(4, 58, 66),
      target: siteVecToWorld(2, 2, -10),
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
      'Symmetrical central park below the stadium featuring four conifer-lined green quadrants, wooden benches, wrought-iron lampposts, a wide interlocking paving promenade, and the secondary archway leading up to the stadium.',
    ...makeBuildingCoords(11, 66),
    cameraView: {
      position: siteVecToWorld(16, 36, 134),
      target: siteVecToWorld(11, 3, 58),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics Khujand campus park Tashkent Avenue',
    accentColor: '#4B8F52',
  },
  {
    id: 'east_rotunda_hall',
    code: 'LIB',
    nameTj: 'Китобхона',
    nameRu: 'Библиотека',
    nameEn: 'TSULBP Scientific Library',
    category: 'Library & Reading Halls',
    stories: 2,
    departmentsTj: [
      'Китобхонаи илмӣ ва электронӣ',
      'Толори хониши асосӣ (ротондаи ҷанубӣ)',
      'Фонди китобҳои таълимӣ ва илмӣ',
    ],
    departmentsRu: [
      'Научная и электронная библиотека',
      'Главный читальный зал (южная ротонда)',
      'Фонд учебной и научной литературы',
    ],
    descriptionEn:
      'Long standing-seam red-roofed hall east of the stadium with a rounded semicircular southern reading rotunda, travertine pilasters, and dense rows of conifers along its western facade.',
    ...makeBuildingCoords(44, -12),
    cameraView: {
      position: siteVecToWorld(82, 32, 34),
      target: siteVecToWorld(44, 5, -10),
    },
    searchQuery:
      'TSULBP Khujand scientific library Китобхонаи ДДҲБСТ reading hall',
    accentColor: '#A93226',
  },
  {
    id: 'south_stadium_pavilion',
    code: 'TP',
    nameTj: 'Парки технологии ДДҲБСТ',
    nameRu: 'Технопарк ДДҲБСТ',
    nameEn: 'TSULBP Technopark',
    category: 'Innovation & Technology',
    stories: 1,
    departmentsTj: [
      'Парки технологии донишгоҳ',
      'Инкубатори тиҷоратӣ ва стартапҳо',
      'Лабораторияҳои рақамӣ ва IT',
    ],
    departmentsRu: [
      'Технологический парк ДДҲБСТ',
      'Бизнес-инкубатор и стартапы',
      'Цифровые и IT-лаборатории',
    ],
    descriptionEn:
      'Single-story red-roofed pavilion positioned along the southern edge of the eastern terrace directly below the Library rotunda.',
    ...makeBuildingCoords(36, 14),
    cameraView: {
      position: siteVecToWorld(64, 24, 54),
      target: siteVecToWorld(36, 4, 14),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics Technopark Технопарк ДДҲБСТ Парки технологии Khujand',
    accentColor: '#C0392B',
  },
  {
    id: 'sports_hall',
    code: 'SH',
    nameTj: 'Толори варзишӣ',
    nameRu: 'Спортивный зал',
    nameEn: 'TSULBP Sports Hall',
    category: 'Athletics & Indoor Sports',
    stories: 1,
    departmentsTj: [
      'Толори варзишии пӯшида',
      'Майдончаҳои волейбол, баскетбол ва гӯштин',
    ],
    departmentsRu: [
      'Крытый спортивный зал',
      'Площадки для волейбола, баскетбола и борьбы',
    ],
    descriptionEn:
      'Elongated single-story beige building with a standing-seam red pitched roof directly north of the Main Academic Building.',
    ...makeBuildingCoords(-82, -18),
    cameraView: {
      position: siteVecToWorld(-56, 28, 22),
      target: siteVecToWorld(-82, 4, -18),
    },
    searchQuery:
      'TSULBP Khujand sports hall indoor gymnasium Толори варзишӣ ДДҲБСТ',
    accentColor: '#9E2A22',
  },
  {
    id: 'northeast_main_hall',
    code: 'B2',
    nameTj: 'Бинои таълимии шимолу шарқӣ',
    nameRu: 'Северо-восточный учебный корпус',
    nameEn: 'Northeast Academic Complex',
    category: 'Faculties & Lecture Halls',
    stories: 5,
    departmentsTj: [
      'Факултети молия',
      'Факултети баҳисобгирӣ ва андоз',
      'Факултети сиёсатшиносӣ ва муносибатҳои байналхалқӣ',
    ],
    departmentsRu: [
      'Финансовый факультет',
      'Факультет учёта и налогообложения',
      'Факультет политологии и международных отношений',
    ],
    descriptionEn:
      'Multi-story travertine-beige academic complex in the top-right sector featuring pitched roof, detailed reflective window grids, projecting front-right wing, eastern semicircular bay, and dense conifer groves in front.',
    ...makeBuildingCoords(40, -64),
    cameraView: {
      position: siteVecToWorld(74, 42, -4),
      target: siteVecToWorld(40, 10, -64),
    },
    searchQuery:
      'Tajik State University of Law, Business and Politics Faculty of Finance Accounting Tax Politics International Relations',
    accentColor: '#D6AE5A',
  },
  {
    id: 'building_5_new',
    code: 'K5',
    nameTj: 'Бинои нави 5-ум',
    nameRu: 'ТГУ 5 корпус (новый)',
    nameEn: 'New 5th Building & North Annexes',
    category: 'Flagship Modern Complex',
    stories: 3,
    departmentsTj: [
      'Факултети инноватсия ва телекоммуникатсия',
      'Маркази технологияҳои рақамӣ ва имтиҳонӣ',
      'Биноҳои маъмурии шимолӣ',
    ],
    departmentsRu: [
      'Факультет инноваций и телекоммуникаций',
      'Центр цифровых технологий и тестирования',
      'Северные административные корпуса и ротонда',
    ],
    descriptionEn:
      'Twin administrative and academic buildings directly behind the top-right complex, featuring pitched roofs, twin dormer bays, western orange-ochre wing, and eastern semicircular glass rotunda.',
    ...makeBuildingCoords(42, -94),
    cameraView: {
      position: siteVecToWorld(82, 34, -46),
      target: siteVecToWorld(38, 8, -94),
    },
    searchQuery:
      'TSULBP 5th building Khujand ТГУ 5 корпус новый Худжанд Faculty of Innovation and Telecommunications',
    accentColor: '#E8C56C',
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview (Blueprint View)',
    shortLabel: 'Overview',
    position: siteVecToWorld(2, 136, 208),
    target: siteVecToWorld(2, 4, -8),
  },
  {
    id: 'main_gate',
    label: 'Main Gate & Gardens',
    shortLabel: 'Main Gate',
    position: siteVecToWorld(-66, 26, 150),
    target: siteVecToWorld(-76, 5, 76),
  },
  {
    id: 'rectorate',
    label: 'Main Building & Fountain',
    shortLabel: 'Main Bldg',
    position: siteVecToWorld(-56, 36, 86),
    target: siteVecToWorld(-84, 9, 24),
  },
  {
    id: 'stadium',
    label: 'TSULBP Stadium & Park',
    shortLabel: 'Stadium',
    position: siteVecToWorld(8, 56, 68),
    target: siteVecToWorld(4, 2, -6),
  },
  {
    id: 'academic',
    label: 'Academic Complex (NE)',
    shortLabel: 'Academic',
    position: siteVecToWorld(74, 42, -2),
    target: siteVecToWorld(40, 10, -72),
  },
  {
    id: 'topdown',
    label: 'Top-Down Plan',
    shortLabel: 'Plan',
    position: siteVecToWorld(0, 280, 14),
    target: siteVecToWorld(0, 0, -4),
  },
];

/**
 * Fallback local OSM context (Tashkent Avenue, SE roundabout directly adjacent to campus,
 * 17th Microdistrict perimeter streets, and surrounding residential/institutional blocks).
 */
export function getFallbackOsmDataset(): OsmDataset {
  const roads: OsmPolygon[] = [
    {
      id: 'fallback-tashkent-ave-main',
      kind: 'road',
      name: 'просп. Ташкентский',
      width: 18,
      points: [
        siteToWorld(-260, 126),
        siteToWorld(-140, 126),
        siteToWorld(-20, 126),
        siteToWorld(85, 126),
        siteToWorld(138, 118),
      ],
    },
    {
      id: 'fallback-tashkent-roundabout',
      kind: 'road',
      name: 'Круг Ташкентский',
      width: 12,
      points: [
        siteToWorld(138, 104),
        siteToWorld(146, 118),
        siteToWorld(162, 124),
        siteToWorld(176, 118),
        siteToWorld(182, 104),
        siteToWorld(176, 90),
        siteToWorld(162, 84),
        siteToWorld(146, 90),
        siteToWorld(138, 104),
      ],
    },
    {
      id: 'fallback-east-street',
      kind: 'road',
      name: '17-мкр Восточная ул.',
      width: 11,
      points: [
        siteToWorld(148, 86),
        siteToWorld(148, 0),
        siteToWorld(148, -90),
        siteToWorld(148, -155),
      ],
    },
    {
      id: 'fallback-tashkent-ave-east',
      kind: 'road',
      name: 'просп. Ташкентский (восток)',
      width: 16,
      points: [
        siteToWorld(182, 104),
        siteToWorld(230, 104),
        siteToWorld(290, 104),
      ],
    },
    {
      id: 'fallback-west-street',
      kind: 'road',
      name: '17-мкр Западная ул.',
      width: 11,
      points: [
        siteToWorld(-154, 126),
        siteToWorld(-154, 30),
        siteToWorld(-154, -40),
        siteToWorld(-154, -125),
      ],
    },
    {
      id: 'fallback-north-street',
      kind: 'road',
      name: '17-мкр Северная ул.',
      width: 10,
      points: [
        siteToWorld(-154, -125),
        siteToWorld(-30, -125),
        siteToWorld(70, -125),
        siteToWorld(148, -125),
      ],
    },
  ];

  const buildings: OsmPolygon[] = [
    {
      id: 'fallback-ctx-imon-sw',
      kind: 'building',
      name: 'ЗАО МДО "Имон Интернешнл"',
      height: 15,
      points: [
        siteToWorld(-212, 80),
        siteToWorld(-178, 80),
        siteToWorld(-178, 108),
        siteToWorld(-212, 108),
      ],
    },
    {
      id: 'fallback-ctx-west-school-1',
      kind: 'building',
      name: '17-мкр корпус',
      height: 12,
      points: [
        siteToWorld(-224, -42),
        siteToWorld(-184, -42),
        siteToWorld(-184, -18),
        siteToWorld(-224, -18),
      ],
    },
    {
      id: 'fallback-ctx-west-school-2',
      kind: 'building',
      name: '17-мкр жилой блок',
      height: 14,
      points: [
        siteToWorld(-224, -10),
        siteToWorld(-184, -10),
        siteToWorld(-184, 14),
        siteToWorld(-224, 14),
      ],
    },
    {
      id: 'fallback-ctx-north-res-1',
      kind: 'building',
      height: 11,
      points: [
        siteToWorld(-88, -158),
        siteToWorld(-42, -158),
        siteToWorld(-42, -138),
        siteToWorld(-88, -138),
      ],
    },
    {
      id: 'fallback-ctx-north-res-2',
      kind: 'building',
      height: 11,
      points: [
        siteToWorld(-18, -158),
        siteToWorld(30, -158),
        siteToWorld(30, -138),
        siteToWorld(-18, -138),
      ],
    },
    {
      id: 'fallback-ctx-north-res-3',
      kind: 'building',
      height: 12,
      points: [
        siteToWorld(54, -158),
        siteToWorld(104, -158),
        siteToWorld(104, -138),
        siteToWorld(54, -138),
      ],
    },
    {
      id: 'fallback-ctx-south-ave-1',
      kind: 'building',
      height: 16,
      points: [
        siteToWorld(-116, 146),
        siteToWorld(-62, 146),
        siteToWorld(-62, 168),
        siteToWorld(-116, 168),
      ],
    },
    {
      id: 'fallback-ctx-south-ave-2',
      kind: 'building',
      height: 16,
      points: [
        siteToWorld(-34, 146),
        siteToWorld(22, 146),
        siteToWorld(22, 168),
        siteToWorld(-34, 168),
      ],
    },
    {
      id: 'fallback-ctx-south-ave-3',
      kind: 'building',
      height: 18,
      points: [
        siteToWorld(50, 146),
        siteToWorld(106, 146),
        siteToWorld(106, 168),
        siteToWorld(50, 168),
      ],
    },
  ];

  return {
    source: 'fallback',
    buildings,
    roads,
    fetchedAt: Date.now(),
  };
}
