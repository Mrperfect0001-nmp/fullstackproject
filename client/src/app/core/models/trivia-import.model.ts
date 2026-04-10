export interface QuestionOption {
  text: string;
  isCorrect: boolean;
}

export interface NormalizedQuestion {
  questionText: string;
  type: 'mcq' | 'true-false';
  options: QuestionOption[];
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  explanation: string;
  sourceId: string;
}

export interface ImportCriteria {
  source: 'opentdb' | 'trivia-api' | 'auto';
  amount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  type?: 'multiple' | 'boolean' | 'both';
  opentdbCategoryId?: number;
  triviaApiCategory?: string;
  categorySlug?: string;
}

export interface PreviewResponse {
  success: boolean;
  data: {
    questions: NormalizedQuestion[];
    summary: {
      total: number;
      easy: number;
      medium: number;
      hard: number;
      mcq: number;
      trueFalse: number;
    };
  };
}

export interface SaveResponse {
  success: boolean;
  data: {
    imported: number;
    skipped: number;
  };
}

export interface GenerateQuizDto extends ImportCriteria {
  quizTitle: string;
  quizDescription?: string;
  categorySlug: string;
  timeLimit?: number;
  passingScore?: number;
  publishMode?: 'draft' | 'published';
}

export interface Quiz {
  _id: string;
  title: string;
  slug: string;
  description: string;
  category: {
    _id: string;
    name: string;
    slug: string;
    icon: string;
    color: string;
  };
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimit: number;
  passingScore: number;
  totalQuestions: number;
  isPublished: boolean;
  isFeatured: boolean;
}

export interface GenerateQuizResponse {
  success: boolean;
  data: {
    quiz: Quiz;
    questionCount: number;
  };
}

export const OPENTDB_CATEGORIES = [
  { id: 9, name: 'General Knowledge', slug: 'general-knowledge' },
  { id: 10, name: 'Literature (Books)', slug: 'literature' },
  { id: 11, name: 'Movies & Film', slug: 'movies-tv' },
  { id: 12, name: 'Music', slug: 'music' },
  { id: 14, name: 'Television', slug: 'entertainment' },
  { id: 17, name: 'Science & Nature', slug: 'science-tech' },
  { id: 18, name: 'Computers', slug: 'science-tech' },
  { id: 19, name: 'Mathematics', slug: 'science-tech' },
  { id: 21, name: 'Sports', slug: 'sports' },
  { id: 22, name: 'Geography', slug: 'geography' },
  { id: 23, name: 'History', slug: 'history' },
  { id: 25, name: 'Art', slug: 'arts-culture' },
  { id: 27, name: 'Animals', slug: 'science-tech' },
];

export const TRIVIA_API_CATEGORIES = [
  { id: 'general_knowledge', name: 'General Knowledge', slug: 'general-knowledge' },
  { id: 'history', name: 'History', slug: 'history' },
  { id: 'geography', name: 'Geography', slug: 'geography' },
  { id: 'science', name: 'Science', slug: 'science-tech' },
  { id: 'music', name: 'Music', slug: 'music' },
  { id: 'sport_and_leisure', name: 'Sports', slug: 'sports' },
  { id: 'film_and_tv', name: 'Film & TV', slug: 'movies-tv' },
  { id: 'arts_and_literature', name: 'Arts & Literature', slug: 'literature' },
  { id: 'society_and_culture', name: 'Society & Culture', slug: 'current-affairs' },
  { id: 'food_and_drink', name: 'Food & Drink', slug: 'general-knowledge' },
];
