export type TracebaseDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type TracebaseEvidenceFormat = 'text' | 'json';

export interface TracebaseEvidenceFile {
  filename: string;
  format: TracebaseEvidenceFormat;
  description: string;
  content: string;
}

export interface TracebaseTaskPublic {
  id: string;
  order: number;
  title: string;
  concept: string;
  question: string;
  placeholder?: string;
  hint: string;
}

export interface TracebaseFinalChallengePublic {
  title: string;
  prompt: string;
  placeholder?: string;
  hint: string;
}

export interface TracebaseConclusion {
  summary: string;
  takeaways: string[];
  nextRoomSlug: string | null;
}

export interface TracebaseRoomSummary {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  difficulty: TracebaseDifficulty;
  estimatedMinutes: number;
  prerequisites: string[];
  taskCount: number;
  evidenceFilenames: string[];
  nextRoomSlug: string | null;
}

export interface TracebaseRoomPublic {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  difficulty: TracebaseDifficulty;
  estimatedMinutes: number;
  prerequisites: string[];
  caseBrief: string;
  learningObjectives: string[];
  evidenceFiles: TracebaseEvidenceFile[];
  tasks: TracebaseTaskPublic[];
  finalChallenge: TracebaseFinalChallengePublic;
  conclusion: TracebaseConclusion;
  updatedAt: string;
}

// Admin-only structures (acceptedAnswers only served over authenticated admin endpoints)
export interface TracebaseTaskAdmin extends TracebaseTaskPublic {
  acceptedAnswers: string[];
  explanation: string;
}

export interface TracebaseFinalChallengeAdmin extends TracebaseFinalChallengePublic {
  acceptedAnswers: string[];
  explanation: string;
}

export interface TracebaseRoomAdmin extends Omit<TracebaseRoomPublic, 'tasks' | 'finalChallenge'> {
  tasks: TracebaseTaskAdmin[];
  finalChallenge: TracebaseFinalChallengeAdmin;
}

export interface TracebaseValidationResult {
  correct: boolean;
  feedback: string;
  explanation?: string;
}

export interface TracebaseRoomProgress {
  solvedTaskIds: string[];
  challengeSolved: boolean;
  revealedHints: string[];
  completedAt?: string;
}

export type TracebaseProgressMap = Record<string, TracebaseRoomProgress>;
