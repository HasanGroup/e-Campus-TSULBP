export type AppLanguage = 'ru' | 'tj' | 'en';

export type ActiveTourMode = 'none' | 'standard' | 'vip' | 'trailer';

export type CameraPresetId =
  | 'overview'
  | 'main_gate'
  | 'rectorate'
  | 'stadium'
  | 'academic'
  | 'topdown';

export type NavigationMode = 'orbit' | 'walk' | 'drone';

export type WalkPerspective = 'third' | 'first';

export type TrailerAspect = '9:16' | '16:9';

export interface TrailerExportState {
  recording: boolean;
  aspect: TrailerAspect;
  withSubtitles: boolean;
  progressPct: number;
  videoUrl: string | null;
  fileExt: 'mp4' | 'webm';
  errorMsg: string | null;
}

export type LightingMode = 'morning' | 'day' | 'midday' | 'sunset' | 'night';

export interface LayerVisibility {
  buildingLabels: boolean;
  radar: boolean;
}

export interface VirtualInputState {
  moveX: number;
  moveY: number;
  vertical: number;
  sprint: boolean;
  lookDx: number;
  lookDy: number;
  jumpQueue: number;
}

export interface PlayerTelemetry {
  siteX: number;
  siteZ: number;
  altitudeM: number;
  headingDeg: number;
  speedKmh: number;
  zoneRu: string;
  zoneTj: string;
  lat: number;
  lng: number;
  insideBuildingId?: string | null;
  activeFloor?: number | null;
}

export type InteractableKind =
  | 'door'
  | 'elevator'
  | 'schedule'
  | 'computer'
  | 'printer'
  | 'ereception'
  | 'cafeteria'
  | 'project_expo';

export type TechnoparkProjectId = 'mars' | 'vtortj' | 'vatan360';

export interface ActiveInteractPrompt {
  id: string;
  kind: InteractableKind;
  labelRu: string;
  labelTj: string;
  subRu?: string;
  subTj?: string;
  buildingId: string;
  floor?: number;
  doorId?: string;
  elevatorBuildingId?: string;
  roomTitleRu?: string;
  roomTitleTj?: string;
  projectId?: TechnoparkProjectId;
}

export interface ElevatorHudState {
  buildingId: string;
  maxFloors: number;
  currentFloor: number;
  targetFloor: number;
  moving: boolean;
}

export interface TerminalInfoModalData {
  kind: 'schedule' | 'computer' | 'printer';
  titleRu: string;
  titleTj: string;
  subtitleRu: string;
  subtitleTj: string;
  buildingId: string;
}

export type SmartRoomStatus = 'class' | 'free' | 'lab_conf';

export interface TeleportLocation {
  id: string;
  buildingId: string;
  floor: number;
  labelRu: string;
  labelTj: string;
  subRu: string;
  subTj: string;
  siteX: number;
  siteY: number;
  siteZ: number;
  yawRad: number;
}

export interface RouteLiveProgress {
  remainingMeters: number;
  walkMinutes: number;
  instructionRu: string;
  instructionTj: string;
  arrived: boolean;
}

export type CampusScheduleMode = 'auto' | 'break' | 'class';

export interface CampusScheduleStatus {
  timeHours: number;
  formattedTime: string;
  phaseId: string;
  labelRu: string;
  labelTj: string;
  subLabelRu: string;
  subLabelTj: string;
  isCampusOpen: boolean;
  isNight: boolean;
  isBreak: boolean;
  occupancyPct: number;
}

export interface TeacherScheduleEntry {
  id: string;
  nameRu: string;
  nameTj: string;
  roleRu: string;
  roleTj: string;
  facultyRu: string;
  facultyTj: string;
  officeBuildingId: string;
  officeFloor: number;
  officeRoom: string;
  officeLocatorId: string;
  classBuildingId: string;
  classFloor: number;
  classRoom: string;
  classLocatorId: string;
  subjectRu: string;
  subjectTj: string;
  pairTime: string;
}

export interface CampusBuildingMeta {
  id: string;
  code: string;
  nameTj: string;
  nameRu: string;
  nameEn: string;
  categoryTj: string;
  categoryRu: string;
  stories: number;
  enterable?: boolean;
  departmentsTj: string[];
  departmentsRu: string[];
  descriptionTj: string;
  descriptionRu: string;
  descriptionEn: string;
  /** World Three.js meters [x, z] */
  localPos: [number, number];
  /** Geographic WGS84 coordinates */
  lat: number;
  lng: number;
  /** Recommended camera position and target when flying to this building */
  cameraView: {
    position: [number, number, number];
    target: [number, number, number];
  };
  searchQuery: string;
  accentColor: string;
}

export interface CameraPreset {
  id: CameraPresetId;
  labelRu: string;
  labelTj: string;
  shortLabelRu: string;
  shortLabelTj: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface AutoTourStop {
  id: string;
  titleRu: string;
  titleTj: string;
  subtitleRu: string;
  subtitleTj: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface ProjectedLabel {
  id: string;
  nameTj: string;
  nameRu: string;
  code: string;
  x: number;
  y: number;
  visible: boolean;
  selected: boolean;
}

export interface CampusSearchSource {
  title: string;
  uri: string;
}

export interface CampusSearchResult {
  summary: string;
  sources: CampusSearchSource[];
}

export type FloorSelection = 'all' | 'roof' | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface DoorPlaqueInfo {
  id: string;
  buildingId: string;
  floor: number;
  roomNumber: string;
  titleRu: string;
  titleTj: string;
  departmentRu: string;
  departmentTj: string;
  statusMode: 'lecture' | 'office' | 'lab' | 'hall';
  siteX: number;
  siteY: number;
  siteZ: number;
  screenX?: number;
  screenY?: number;
}

export interface CampusLocatorItem {
  id: string;
  buildingId: string;
  floorRu: string;
  floorTj: string;
  floorNum?: number;
  room: string;
  titleRu: string;
  titleTj: string;
  personRu: string;
  personTj: string;
  hoursRu: string;
  hoursTj: string;
  kind: 'department' | 'faculty' | 'admin' | 'facility';
}

export interface CampusRouteResult {
  fromId: string;
  toId: string;
  pointsSite: Array<[number, number]>;
  indoorPointsSite?: Array<[number, number, number]>;
  targetFloor?: number;
  targetRoomLabelRu?: string;
  targetRoomLabelTj?: string;
  distanceMeters: number;
  walkMinutes: number;
}


