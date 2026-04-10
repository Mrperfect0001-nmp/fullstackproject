export const OPENTDB_CATEGORIES = [
  { id: 9, name: 'General Knowledge', quizmasterSlug: 'general-knowledge' },
  { id: 10, name: 'Literature (Books)', quizmasterSlug: 'literature' },
  { id: 11, name: 'Movies & Film', quizmasterSlug: 'movies-tv' },
  { id: 12, name: 'Music', quizmasterSlug: 'music' },
  { id: 14, name: 'Television', quizmasterSlug: 'entertainment' },
  { id: 17, name: 'Science & Nature', quizmasterSlug: 'science-tech' },
  { id: 18, name: 'Computers', quizmasterSlug: 'science-tech' },
  { id: 19, name: 'Mathematics', quizmasterSlug: 'science-tech' },
  { id: 21, name: 'Sports', quizmasterSlug: 'sports' },
  { id: 22, name: 'Geography', quizmasterSlug: 'geography' },
  { id: 23, name: 'History', quizmasterSlug: 'history' },
  { id: 25, name: 'Art', quizmasterSlug: 'arts-culture' },
  { id: 27, name: 'Animals', quizmasterSlug: 'science-tech' },
];

export const TRIVIA_API_CATEGORIES = [
  { id: 'general_knowledge', quizmasterSlug: 'general-knowledge' },
  { id: 'history', quizmasterSlug: 'history' },
  { id: 'geography', quizmasterSlug: 'geography' },
  { id: 'science', quizmasterSlug: 'science-tech' },
  { id: 'music', quizmasterSlug: 'music' },
  { id: 'sport_and_leisure', quizmasterSlug: 'sports' },
  { id: 'film_and_tv', quizmasterSlug: 'movies-tv' },
  { id: 'arts_and_literature', quizmasterSlug: 'literature' },
  { id: 'society_and_culture', quizmasterSlug: 'current-affairs' },
  { id: 'food_and_drink', quizmasterSlug: 'general-knowledge' },
];

export const getCategoryIdBySlug = (
  slug: string,
  source: 'opentdb' | 'trivia-api'
): string | number | undefined => {
  if (source === 'opentdb') {
    return OPENTDB_CATEGORIES.find((c) => c.quizmasterSlug === slug)?.id;
  } else {
    return TRIVIA_API_CATEGORIES.find((c) => c.quizmasterSlug === slug)?.id;
  }
};
