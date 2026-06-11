export type SchoolLevel = 'SIXIEME'|'CINQUIEME'|'QUATRIEME'|'TROISIEME'|'SECONDE'|'PREMIERE'|'TERMINALE';
export type UserRole = 'STUDENT'|'TEACHER'|'ADMIN';
export type MessageRole = 'USER'|'ASSISTANT';
export type ProgressStatus = 'NOT_STARTED'|'IN_PROGRESS'|'COMPLETED';
export type Difficulty = 'EASY'|'MEDIUM'|'HARD';
export type Language = 'FR'|'WO';
export type ChatMode = 'CHAT'|'BFEM'|'BAC'|'REVISION_SHEET'|'PHOTO';

export interface User {
  id:number; email:string; firstName:string; lastName:string; fullName:string;
  level:SchoolLevel; levelDisplayName:string; cycle:string; exam:string;
  examYear:boolean; role:UserRole; avatarUrl?:string; totalPoints:number;
  subjects:string[]; enabled:boolean; language:Language; whatsappNumber?:string;
  createdAt:string; accountExpiresAt?:string; daysUntilExpiry?:number;
}

export interface RegisterRequest {
  firstName:string; lastName:string; email:string; password:string;
  level:SchoolLevel; language:Language; whatsappNumber?:string;
}
export interface LoginRequest { email:string; password:string; }
export interface AuthResponse { token:string; refreshToken:string; user:User; }
export interface MessageResponse { message:string; success:boolean; }
export interface LevelInfo {
  value:SchoolLevel; displayName:string; cycle:string;
  exam:string; examYear:boolean; subjects:string[];
}

export interface Course { id:number; title:string; description:string; subject:string; level:SchoolLevel; levelDisplayName:string; durationMinutes:number; difficulty:Difficulty; totalLessons:number; completionPercent:number; progressStatus:ProgressStatus; earnedPoints:number; published?:boolean; createdAt:string; }
export interface Lesson { id:number; title:string; content:string; orderIndex:number; type:'TEXT'|'VIDEO'|'QUIZ'|'EXERCISE'; videoUrl?:string; durationMinutes:number; exercises:Exercise[]; completed?:boolean; }
export interface Exercise { id:number; question:string; type:'QCM'|'TRUE_FALSE'|'SHORT_ANSWER'|'FILL_BLANK'; options:string[]; points:number; correctAnswer:string; explanation?:string; }
export interface Progress { courseId:number; courseTitle:string; subject:string; completedLessons:number; totalLessons:number; completionPercent:number; status:ProgressStatus; earnedPoints:number; lastAccessed:string; }
export interface SubjectInfo { name:string; totalCourses:number; completedCourses:number; progressPercent:number; iconClass:string; colorClass:string; }
export interface StudentStats { totalCoursesStarted:number; totalCoursesCompleted:number; totalPoints:number; totalLessonsCompleted:number; }

export interface ChatMessage {
  id?:number; role:MessageRole; content:string; subject?:string;
  mode?:ChatMode; liked?:boolean; createdAt?:string; isLoading?:boolean;
}
export interface ChatRequest {
  message:string; subject?:string; sessionId?:string;
  language?:Language; mode?:ChatMode;
  imageBase64?:string; imageMediaType?:string;
}
export interface ChatResponse { id:number; content:string; sessionId:string; mode:string; createdAt:string; }
export interface RevisionSheetResponse { title:string; subject:string; level:string; content:string; language:string; }

// Admin
export interface CreateCourseRequest { title:string; description:string; subject:string; level:SchoolLevel; difficulty:Difficulty; durationMinutes:number; published:boolean; }
export interface CreateLessonRequest { title:string; content:string; orderIndex:number; type:'TEXT'|'VIDEO'|'QUIZ'|'EXERCISE'; videoUrl?:string; durationMinutes:number; }
export interface CreateExerciseRequest { question:string; type:'QCM'|'TRUE_FALSE'|'SHORT_ANSWER'|'FILL_BLANK'; options:string[]; correctAnswer:string; explanation:string; points:number; }
export interface AdminStats { totalUsers:number; totalCourses:number; totalLessons:number; totalMessages:number; }
