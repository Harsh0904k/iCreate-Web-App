
export enum GameLevel {
  START = -1,
  CIPHER = 0,
  CPP_CODING = 1,
  CPP_CODING_ADVANCED = 2,
  CPP_BINARY_FUSION = 3,
  IOT_CONNECT = 4,
  TUTORIAL = 5,
  SERIES = 6,
  PARALLEL = 7,
  LOGIC_GATES = 8,
  SIGNAL_SYNC = 9,
  GRID_OPERATOR = 10,
  COMPLETE = 11
}

export enum AppView {
  WELCOME = 'WELCOME',
  LOGIN_SELECTION = 'LOGIN_SELECTION',
  STUDENT_DASHBOARD = 'STUDENT_DASHBOARD',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  CORE_TEAM_DASHBOARD = 'CORE_TEAM_DASHBOARD',
  GAME = 'GAME',
  ABOUT = 'ABOUT',
  COUNCIL = 'COUNCIL',
  CERT_VERIFY = 'CERT_VERIFY'
}

export type UserType = 'student' | 'admin' | 'core-team';

export type TeamRole = 
  | 'Admin'
  | 'Faculty Coordinator'
  | 'President'
  | 'Vice President'
  | 'Student Coordinator'
  | 'Lead' 
  | 'Co-Lead' 
  | 'Recruitment Lead'
  | 'Recruitment Co-Lead'
  | 'Finance Lead'
  | 'Finance Co-Lead'
  | 'Core Member' 
  | 'Member';

export interface CertificateConfig {
  clubName?: string;
  headerSubtext?: string;
  titlePrefix?: string;
  certType?: string;
  mainTitle?: string;
  recipientLabel?: string;
  idLabel?: string;
  description?: string;
  facultyNameOverride?: string;
  signatureRole?: string;
  dateLabel?: string;
  footerLeft?: string;
  footerRight?: string;
  collegeLogoUrl?: string;
  clubLogoUrl?: string;
}

export interface DaySchedule {
  day: string; // e.g., "Monday"
  slots: string[]; // e.g., ["09:00", "11:00"]
}

export interface RegistrationData {
  name: string;
  regNumber: string;
  batch: string;
  phoneNumber: string;
  gender: string;
  teamName?: string; // Specific for core-team members
  teamRole?: TeamRole; // Hierarchy within the department
  timestamp: number;
  certificateIssued?: boolean; // Track if the admin has granted a certificate
  certificateNumber?: string; // The official unique identifier for the certificate
  certificateConfig?: CertificateConfig; // Per-user overrides for the certificate
  timetable?: DaySchedule[]; // New: Student class schedule/busy slots
}

export interface EventConfig {
  startTime: number | null;
  endTime: number | null;
  roundId: string;   // Unique ID for the current round (e.g. timestamp or hash)
  roundName: string; // Human-readable name (e.g. "Qualifier A")
}

export interface ClubBranding {
  collegeLogo?: string; // Base64
  clubLogo?: string;    // Base64
}

export interface ClubStats {
  activeCreators: string;
  eventsHosted: string;
  projectsMade: string;
  registeredStudents: string;
  facultyName?: string;
  facultyEmail?: string;
}

export interface User {
  username: string;
  type: UserType;
  registration?: RegistrationData;
}

export interface Player extends User {
  startTime: number;
  endTime?: number;
  currentLevel: GameLevel;
  attempts: number;
}

export interface LeaderboardEntry {
  username: string;
  displayName?: string; // The agent's real name
  regNumber?: string;    // The agent's registration number
  teamName?: string;    // Department or Team name if applicable
  totalTime: number; // in milliseconds
  timestamp: number;
  roundId: string;   // Links entry to a specific round
  levelReached: number; // The highest level completed
  startTime: number;    // When the user first started this round
}

export interface Team {
  id: string;
  name: string;
}

export interface EventGroup {
  id: string;
  name: string;
  studentUsernames: string[];
  createdAt: number;
  defaultTemplate?: CertificateConfig;
}
