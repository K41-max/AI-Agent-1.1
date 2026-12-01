// lib/types.ts
export type ExamType = "common" | "secondary";

export type Subject = {
  id: string;
  name: string;
  exam_type: ExamType;
  target_score: number | null;
};

export type StudySession = {
  id: string;
  subject_id: string;
  title: string;
  start_at: string;
  end_at: string;
  status: "planned" | "done" | "skipped";
  actual_minutes: number;
};

export type MockExam = {
  id: string;
  subject_id: string;
  exam_type: ExamType;
  title: string;
  total_questions: number | null;
  correct_count: number | null;
  score: number | null;
  time_limit_minutes: number | null;
  taken_at: string | null;
};

export type MockExamQuestion = {
  id: number;
  question: string;
  choices?: string[];
  answer: string;
  points: number;
};

export type MockExamPayload = {
  title: string;
  timeLimitMinutes: number;
  questions: MockExamQuestion[];
};

export type ProgressSummary = {
  subject: string;
  examType: ExamType;
  sessionCompletionRate: number;
  recentAverageAccuracy: number | null;
  recentExams: Array<{
    score: number | null;
    correct_count: number | null;
    total_questions: number | null;
    taken_at: string | null;
  }>;
};
