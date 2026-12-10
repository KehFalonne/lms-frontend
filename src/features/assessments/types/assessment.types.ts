export type QuestionType =
  | "MULTIPLE_CHOICE"
  | "MULTIPLE_ANSWER"
  | "TRUE_FALSE"
  | "SHORT_ANSWER"
  | "LONG_ANSWER"
  | "NUMERIC"
  | "MATCHING"
  | "FILL_BLANK";

export type AttemptStatus =
  | "IN_PROGRESS"
  | "PAUSED"
  | "SUBMITTED"
  | "AUTO_GRADED"
  | "MANUAL_GRADING"
  | "GRADED"
  | "EXPIRED"
  | "INVALIDATED";

export interface MyAssessmentLastAttempt {
  id: string;
  status: AttemptStatus;
  totalScore: string;
  percentage: string;
  submittedAt: string | null;
}

export interface MyAssessment {
  id: string;
  title: string;
  description: string;
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
  assessmentType: string;
  totalPoints: string;
  timeLimitMinutes: number | null;
  maxAttempts: number;
  attemptsUsed: number;
  availableFrom: string | null;
  availableUntil: string | null;
  passingScore: string;
  canStart: boolean;
  lastAttempt: MyAssessmentLastAttempt | null;
  isCodeGated?: boolean;
  caOpensAt?: string | null;
  caLastEntryAt?: string | null;
  hasAccessCode?: boolean;
}

export interface AssessmentDetail {
  id: string;
  title: string;
  description: string;
  instructions: string;
  assessmentType: string;
  totalPoints: string;
  availableFrom: string | null;
  availableUntil: string | null;
  timeLimitMinutes: number | null;
  maxAttempts: number;
  attemptsUsed: number;
  canStart: boolean;
  passingScore: string;
  // ── Staff-only fields (missing when a student fetches the same endpoint) ──
  status?: "DRAFT" | "PUBLISHED" | "CLOSED" | "ARCHIVED";
  publishedAt?: string | null;
  createdBy?: { id: string } | null;
  questionCount?: number;
  isCodeGated?: boolean;
  hasAccessCode?: boolean;
  caOpensAt?: string | null;
  caLastEntryAt?: string | null;
  serveQuestionCount?: number | null;
  randomizeQuestionOrder?: boolean;
  proctoringEnabled?: boolean;
  proctoringMaxViolations?: number;
  proctoringMode?: "LOGGING" | "LOCKDOWN";
  proctoringEnforcement?: "REVIEW_ONLY" | "AUTO_SUBMIT";
  invigilatorId?: string | null;
}

/** True when any CA-exam workflow feature is configured on the assessment. */
export function isCaConfiguredAssessment(a: AssessmentDetail): boolean {
  return Boolean(
    a.isCodeGated ||
      a.caOpensAt ||
      a.caLastEntryAt ||
      a.serveQuestionCount ||
      a.randomizeQuestionOrder ||
      a.proctoringEnabled ||
      (a.proctoringMaxViolations ?? 0) > 0 ||
      (a.proctoringMode && a.proctoringMode !== "LOGGING") ||
      (a.proctoringEnforcement && a.proctoringEnforcement !== "REVIEW_ONLY")
  );
}

export interface AttemptLiveQuestion {
  id: string; // assessment-question ID
  questionId: string; // underlying question ID
  position: number;
  points: string;
  questionType: QuestionType;
  text: string;
  options: { id: string; text: string; position: number }[];
  blankCount: number | null;
  matchingPairs: { left: string }[];
}

export interface AttemptAnswerState {
  answerText: string;
  selectedOptionIds: string[];
  numericAnswer: string | null;
  answerData: Record<string, unknown>;
}

export interface AttemptLive {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  timeLimitMinutes: number | null;
  startedAt: string;
  expiresAt: string | null;
  status: AttemptStatus;
  totalPoints: string;
  questions: AttemptLiveQuestion[];
  answers: Record<string, AttemptAnswerState>;
  proctoringEnabled: boolean;
  proctoringMaxViolations: number;
  proctoringMode: "LOGGING" | "LOCKDOWN";
  proctoringEnforcement: "REVIEW_ONLY" | "AUTO_SUBMIT";
  proctoringViolationCount: number;
  caInvigilatorMessage: {
    id: string;
    message: string;
    createdAt: string;
  } | null;
}

export interface AttemptResult {
  id: string;
  assessment: string;
  assessmentTitle: string;
  attemptNumber: number;
  status: AttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  totalScore: string;
  percentage: string;
  gradedAt: string | null;
  passingScore: string;
  totalPoints: string;
  passed: boolean | null;
}

// ── CA exam workflow (invigilator-facing) ─────────────────────────

export interface CAInvigilatorSummary {
  id: string;
  name: string;
}

export interface CASessionAttemptStats {
  enteredCount: number;
  inProgressCount: number;
  submittedCount: number;
  flagsCount: number;
}

export interface CASession {
  id: string;
  title: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  assessmentType: string;
  status: string;
  caOpensAt: string | null;
  caLastEntryAt: string | null;
  availableFrom: string | null;
  availableUntil: string | null;
  timeLimitMinutes: number | null;
  codeIssued: boolean;
  proctoringEnabled: boolean;
  invigilator: CAInvigilatorSummary | null;
  attemptStats: CASessionAttemptStats;
}

export interface CAMonitoringStudent {
  id: string;
  student: {
    id: string;
    universityId: string;
    firstName: string;
    lastName: string;
  };
  status: AttemptStatus;
  startedAt: string;
  lastHeartbeatAt: string | null;
  violationCount: number;
  answeredCount: number;
  totalQuestions: number;
  latestEvent: { type: string; createdAt: string } | null;
}

export interface CAMonitoringSummary {
  enteredCount: number;
  inProgressCount: number;
  submittedCount: number;
  flaggedCount: number;
}

export interface CAMonitoringPayload {
  assessment: AssessmentDetail;
  courseOffering: {
    id: string;
    courseCode: string;
    courseTitle: string;
  };
  invigilator: CAInvigilatorSummary | null;
  summary: CAMonitoringSummary;
  students: CAMonitoringStudent[];
}
