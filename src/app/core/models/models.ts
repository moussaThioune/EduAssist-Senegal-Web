export type SchoolLevel = 'CM2'|'SIXIEME'|'CINQUIEME'|'QUATRIEME'|'TROISIEME'|'SECONDE'|'PREMIERE'|'TERMINALE';
export type UserRole = 'STUDENT'|'TEACHER'|'ADMIN';
export type MessageRole = 'USER'|'ASSISTANT';
export type ProgressStatus = 'NOT_STARTED'|'IN_PROGRESS'|'COMPLETED';
export type Difficulty = 'EASY'|'MEDIUM'|'HARD';
export type Language = 'FR'|'WO';
export type ChatMode = 'CHAT'|'BFEM'|'BAC'|'REVISION_SHEET'|'PHOTO';

export interface User {
  id:number; email:string; firstName:string; lastName:string; fullName:string;
  level?:SchoolLevel; levelDisplayName?:string; cycle?:string; exam?:string;
  examYear:boolean; role:UserRole; avatarUrl?:string; totalPoints:number;
  subjects:string[]; enabled:boolean; language:Language; whatsappNumber?:string;
  createdAt:string; accountExpiresAt?:string; daysUntilExpiry?:number;
  school?:string; subject?:string; phone?:string;
}

export interface RegisterRequest {
  firstName:string; lastName:string; email:string; password:string;
  role:'STUDENT'|'TEACHER'; language:Language; whatsappNumber?:string;
  level?:SchoolLevel; school?:string;
  subject?:string; phone?:string;
}
export interface LoginRequest { email:string; password:string; }
export interface AuthResponse { token:string; refreshToken:string; user:User; }
export interface MessageResponse { message:string; success:boolean; }
export interface LevelInfo {
  value:SchoolLevel; displayName:string; cycle:string;
  exam:string; examYear:boolean; subjects:string[];
}

const PRIMAIRE_SUBJECTS = ['Mathématiques','Français','Sciences d\'Observation','Histoire-Géographie','Éducation Civique'];
const COLLEGE_SUBJECTS_6_5 = ['Mathématiques','Français','Sciences de la Vie et de la Terre'];
const COLLEGE_SUBJECTS_4_3 = ['Mathématiques','Français','Sciences de la Vie et de la Terre','Physique-Chimie'];
const LYCEE_SUBJECTS = ['Mathématiques','Français','Histoire-Géographie','Sciences de la Vie et de la Terre','Physique-Chimie','Anglais','Philosophie','Éducation Civique','EPS'];

/** Niveaux scolaires sénégalais (copie statique de SchoolLevel côté backend), utilisés comme valeurs par défaut du formulaire d'inscription si l'API /users/levels est indisponible. */
export const SCHOOL_LEVELS: LevelInfo[] = [
  { value:'CM2', displayName:'CM2', cycle:'Primaire', exam:'CFEE', examYear:true, subjects:PRIMAIRE_SUBJECTS },
  { value:'SIXIEME', displayName:'6ème', cycle:'Collège', exam:'BFEM', examYear:false, subjects:COLLEGE_SUBJECTS_6_5 },
  { value:'CINQUIEME', displayName:'5ème', cycle:'Collège', exam:'BFEM', examYear:false, subjects:COLLEGE_SUBJECTS_6_5 },
  { value:'QUATRIEME', displayName:'4ème', cycle:'Collège', exam:'BFEM', examYear:false, subjects:COLLEGE_SUBJECTS_4_3 },
  { value:'TROISIEME', displayName:'3ème', cycle:'Collège', exam:'BFEM', examYear:true, subjects:COLLEGE_SUBJECTS_4_3 },
  { value:'SECONDE', displayName:'2nde', cycle:'Lycée', exam:'Baccalauréat', examYear:false, subjects:LYCEE_SUBJECTS },
  { value:'PREMIERE', displayName:'1ère', cycle:'Lycée', exam:'Baccalauréat', examYear:false, subjects:LYCEE_SUBJECTS },
  { value:'TERMINALE', displayName:'Terminale', cycle:'Lycée', exam:'Baccalauréat', examYear:true, subjects:LYCEE_SUBJECTS },
];

export interface Course { id:number; title:string; description:string; subject:string; level:SchoolLevel; levelDisplayName:string; durationMinutes:number; difficulty:Difficulty; totalLessons:number; completionPercent:number; progressStatus:ProgressStatus; earnedPoints:number; published?:boolean; createdAt:string; createdByName?:string; }
export interface Lesson { id:number; title:string; content:string; orderIndex:number; type:'TEXT'|'VIDEO'|'QUIZ'|'TEST'|'EXERCISE'; videoUrl?:string; durationMinutes:number; exercises:Exercise[]; completed?:boolean; }
export type ExerciseCategory = 'APPLICATION'|'CONSOLIDATION';
export interface Exercise { id:number; question:string; type:'QCM'|'TRUE_FALSE'|'SHORT_ANSWER'|'FILL_BLANK'; options:string[]; points:number; correctAnswer:string; explanation?:string; category?:ExerciseCategory; }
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
export interface CreateLessonRequest { title:string; content:string; orderIndex:number; type:'TEXT'|'VIDEO'|'QUIZ'|'TEST'|'EXERCISE'; videoUrl?:string; durationMinutes:number; }
export interface CreateExerciseRequest { question:string; type:'QCM'|'TRUE_FALSE'|'SHORT_ANSWER'|'FILL_BLANK'; options:string[]; correctAnswer:string; explanation:string; points:number; category?:ExerciseCategory; }
export interface AdminStats { totalUsers:number; totalCourses:number; totalLessons:number; totalMessages:number; }

// Devoirs
export type DevoirQuestionType = 'QCM'|'TRUE_FALSE'|'SHORT_ANSWER'|'FILL_BLANK'|'OPEN';
export type SubmissionStatus = 'NOT_SUBMITTED'|'SUBMITTED';

export interface DevoirQuestion { id:number; questionText:string; correctAnswer?:string; type:DevoirQuestionType; options:string[]; points:number; orderIndex:number; }
export interface Devoir {
  id:number; title:string; description:string; subject:string; levelDisplayName:string; createdByName?:string;
  level:SchoolLevel; dueDate?:string; createdAt:string; durationMinutes:number; totalPoints:number; totalQuestions:number;
  published:boolean; exam:boolean; questions:DevoirQuestion[]; submissionStatus:SubmissionStatus; myScore?:number; myMaxScore?:number;
}

export interface CreateDevoirQuestionRequest { questionText:string; correctAnswer:string; type:DevoirQuestionType; options:string[]; points:number; orderIndex:number; }
export interface CreateDevoirRequest { title:string; description:string; subject:string; level:SchoolLevel; dueDate?:string; durationMinutes:number; published:boolean; exam:boolean; questions:CreateDevoirQuestionRequest[]; }

export interface AnswerInput { questionId?:number; orderIndex?:number; answer:string; }
export interface SubmitDevoirRequest { answers:AnswerInput[]; }

export interface AnswerResult { answerId:number; questionId:number; questionText:string; studentAnswer:string; correctAnswer?:string; feedback?:string; type:DevoirQuestionType; score:number; maxPoints:number; correct?:boolean|null; }
export interface SubmissionResult { submissionId:number; totalScore:number; maxScore:number; corrected:boolean; submittedAt:string; answers:AnswerResult[]; }
export interface SubmissionSummary { submissionId:number; studentId:number; studentName:string; studentEmail:string; submittedAt:string; totalScore:number; maxScore:number; corrected:boolean; }

export interface BulkSubmissionEntry { studentEmail:string; answers:AnswerInput[]; }
export interface BulkImportRequest { submissions:BulkSubmissionEntry[]; }

// Correction manuelle d'une copie (prof)
export interface CorrectionInput { answerId:number; score:number; feedback?:string; correct?:boolean|null; }
export interface SubmitCorrectionRequest { corrections:CorrectionInput[]; }
export interface BulkImportResult { imported:number; failed:number; errors:string[]; }

// Tableau de bord professeur
export interface TeacherStats { totalCourses:number; totalLessons:number; totalDevoirs:number; totalSubmissions:number; }

// Classes virtuelles (Jitsi)
export type VirtualClassroomStatus = 'SCHEDULED'|'LIVE'|'ENDED';
export interface VirtualClassroom {
  id:number; title:string; subject:string; level:SchoolLevel; levelDisplayName:string;
  teacherName:string; roomName:string; jitsiUrl:string; status:VirtualClassroomStatus;
  scheduledAt?:string; createdAt:string;
}
export interface CreateVirtualClassroomRequest { title:string; subject:string; level:SchoolLevel; scheduledAt?:string; }
export interface StudentInfo { fullName:string; email:string; }
