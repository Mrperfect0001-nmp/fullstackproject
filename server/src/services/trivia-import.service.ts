import axios from 'axios';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function decode(str: string): string {
  return decodeURIComponent(str);
}

function shuffle<T>(arr: T[]): T[] {
  return arr.sort(() => Math.random() - 0.5);
}

export interface FetchOptions {
  source: 'opentdb' | 'trivia-api';
  amount: number;
  opentdbCategoryId?: number;
  triviaApiCategory?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  type?: 'multiple' | 'boolean' | 'both';
  categorySlug?: string;
}

export interface NormalizedQuestion {
  questionText: string;
  type: 'mcq' | 'true-false';
  options: { text: string; isCorrect: boolean }[];
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  explanation: string;
  sourceId: string;
}

async function fetchFromOpenTDB(opts: FetchOptions): Promise<NormalizedQuestion[]> {
  const results: NormalizedQuestion[] = [];
  let remaining = opts.amount;

  while (remaining > 0) {
    const batch = Math.min(remaining, 50);
    const params = new URLSearchParams({
      amount: String(batch),
      difficulty: opts.difficulty,
      encode: 'url3986',
      ...(opts.opentdbCategoryId && { category: String(opts.opentdbCategoryId) }),
      ...(opts.type !== 'both' && opts.type && { type: opts.type }),
    });

    const url = `https://opentdb.com/api.php?${params}`;

    try {
      const { data } = await axios.get(url, { timeout: 15000 });

      if (data.response_code === 1) {
        throw new Error('OpenTDB: not enough questions for this filter combination');
      }
      if (data.response_code === 5) {
        await sleep(6000);
        continue;
      }
      if (data.response_code !== 0) {
        throw new Error(`OpenTDB error code: ${data.response_code}`);
      }

      for (const q of data.results) {
        const isBoolean = q.type === 'boolean';
        const correctDecoded = decode(q.correct_answer);
        const incorrectDecoded = q.incorrect_answers.map(decode);

        const allOptions = isBoolean
          ? [
              { text: 'True', isCorrect: correctDecoded === 'True' },
              { text: 'False', isCorrect: correctDecoded === 'False' },
            ]
          : shuffle([
              { text: correctDecoded, isCorrect: true },
              ...incorrectDecoded.map((t: string) => ({ text: t, isCorrect: false })),
            ]);

        results.push({
          questionText: decode(q.question),
          type: isBoolean ? 'true-false' : 'mcq',
          options: allOptions,
          difficulty: q.difficulty as 'easy' | 'medium' | 'hard',
          points: q.difficulty === 'hard' ? 15 : q.difficulty === 'medium' ? 10 : 5,
          explanation: '',
          sourceId: Buffer.from(decode(q.question)).toString('base64').slice(0, 20),
        });
      }

      remaining -= batch;
      if (remaining > 0) await sleep(5500);
    } catch (error) {
      throw error;
    }
  }

  return results;
}

async function fetchFromTriviaAPI(opts: FetchOptions): Promise<NormalizedQuestion[]> {
  const results: NormalizedQuestion[] = [];
  let remaining = opts.amount;

  while (remaining > 0) {
    const batch = Math.min(remaining, 20);
    const params = new URLSearchParams({
      limit: String(batch),
      difficulty: opts.difficulty,
      ...(opts.triviaApiCategory && { categories: opts.triviaApiCategory }),
      ...(opts.type !== 'both' && opts.type && { type: opts.type }),
    });

    const url = `https://the-trivia-api.com/v2/questions?${params}`;

    try {
      const { data } = await axios.get(url, { timeout: 15000 });

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Trivia API: no results returned');
      }

      for (const q of data) {
        results.push({
          questionText: q.question.text,
          type: q.incorrectAnswers.length === 1 ? 'true-false' : 'mcq',
          options: shuffle([
            { text: q.correctAnswer, isCorrect: true },
            ...q.incorrectAnswers.map((t: string) => ({ text: t, isCorrect: false })),
          ]),
          difficulty: q.difficulty as 'easy' | 'medium' | 'hard',
          points: q.difficulty === 'hard' ? 15 : q.difficulty === 'medium' ? 10 : 5,
          explanation: '',
          sourceId: q.id,
        });
      }

      remaining -= batch;
      if (remaining > 0) await sleep(1000);
    } catch (error) {
      throw error;
    }
  }

  return results;
}

async function fetchIndianTrivia(opts: FetchOptions): Promise<NormalizedQuestion[]> {
  const results: NormalizedQuestion[] = [];

  // Base Indian keywords
  const indianKeywordsByCulture = [
    'India', 'Indian', 'Hindi', 'Sanskrit', 'Hinduism', 'Buddhism', 'Sikhism', 'Jainism',
    'Ashoka', 'Maurya', 'Gupta', 'Mughal', 'Akbar', 'Aurangzeb', 'British Raj', 'British India',
    'Independence Day', 'Independence', 'Indian Constitution', 'Mahatma Gandhi', 'Gandhi',
    'Pandit Nehru', 'Rajendra Prasad', 'Sardar Patel', 'Subhas Chandra Bose', 'Ambedkar'
  ];

  const indianKeywordsByFilm = [
    'Bollywood', 'Indian Cinema', 'Hindi Film', 'Tamil Film', 'Telugu Film', 'Kannada Film', 'Malayalam Film',
    'Raj Kapoor', 'Amitabh Bachchan', 'Shah Rukh Khan', 'Aamir Khan', 'Salman Khan',
    'Yash Chopra', 'Priyanka Chopra', 'Deepika Padukone', 'Ranveer Singh', 'Hrithik Roshan',
    'Madhuri Dixit', 'Sridevi', 'Katrina Kaif', 'Anushka Sharma'
  ];

  const indianKeywordsBySports = [
    'Cricket', 'IPL', 'Indian Premier League', 'Virat Kohli', 'MS Dhoni', 'Sachin Tendulkar',
    'Rohit Sharma', 'Sania Mirza', 'PV Sindhu', 'Neeraj Chopra', 'Mirabai Chanu',
    'Badminton', 'Kabaddi', 'Wrestling', 'Field Hockey', 'Tennis', 'Mary Kom',
    'India cricket team', 'Indian cricket', 'Test cricket', 'ODI', 'T20'
  ];

  const indianKeywordsByGeography = [
    'Delhi', 'Mumbai', 'Kolkata', 'Chennai', 'Bangalore', 'Hyderabad', 'Pune', 'Ahmedabad',
    'Jaipur', 'Lucknow', 'Chandigarh', 'Srinagar', 'Guwahati', 'Cochin', 'Indore',
    'Kerala', 'Tamil Nadu', 'Karnataka', 'Maharashtra', 'Rajasthan', 'Uttar Pradesh',
    'Bihar', 'West Bengal', 'Gujarat', 'Madhya Pradesh', 'Andhra Pradesh', 'Telangana',
    'Odisha', 'Chhattisgarh', 'Jharkhand', 'Haryana', 'Punjab', 'Himachal Pradesh',
    'Uttarakhand', 'Jammu', 'Kashmir', 'Ladakh', 'Sikkim', 'Arunachal Pradesh',
    'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Meghalaya', 'Assam',
    'Taj Mahal', 'Agra', 'Varanasi', 'Goa', 'Himalayas', 'Ganges', 'Deccan', 'Thar Desert'
  ];

  const indianKeywordsByLanguage = [
    'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Marathi', 'Bengali', 'Punjabi',
    'Gujarati', 'Odia', 'Assamese', 'Sanskrit'
  ];

  const indianKeywordsByMusic = [
    'Ravi Shankar', 'A.R. Rahman', 'Lata Mangeshkar', 'Asha Parekh', 'Kishore Kumar',
    'Classical Music', 'Sitar', 'Tabla', 'Raag', 'Hindustani Classical', 'Carnatic Classical'
  ];

  // Category-specific keywords
  const categoryKeywords: { [key: string]: string[] } = {
    'sports': [
      'Cricket', 'IPL', 'Virat Kohli', 'MS Dhoni', 'Sachin Tendulkar', 'Rohit Sharma',
      'Badminton', 'Kabaddi', 'Field Hockey', 'Sania Mirza', 'PV Sindhu'
    ],
    'movies-tv': [
      'Bollywood', 'Hindi Film', 'Tamil Film', 'Telugu Film', 'Shah Rukh Khan',
      'Amitabh Bachchan', 'Aamir Khan', 'Deepika Padukone', 'Priyanka Chopra'
    ],
    'music': [
      'A.R. Rahman', 'Ravi Shankar', 'Lata Mangeshkar', 'Classical Music',
      'Sitar', 'Tabla', 'Raag', 'Hindustani', 'Carnatic'
    ],
    'geography': [
      'Delhi', 'Mumbai', 'Kolkata', 'Tamil Nadu', 'Kerala', 'Maharashtra',
      'Taj Mahal', 'Himalayas', 'Ganges', 'Deccan'
    ],
    'history': [
      'India', 'Indian', 'Mughal', 'British Raj', 'Independence', 'Gandhi',
      'Ashoka', 'Maurya', 'Constitution'
    ],
    'literature': [
      'Hindi', 'Tamil', 'Telugu', 'Sanskrit', 'Indian', 'Bengali',
      'Premchand', 'Munshi', 'Indian authors'
    ]
  };

  // Combine keywords based on category
  let priorityKeywords = categoryKeywords[opts.categorySlug || ''] || [];
  const allKeywords = [
    ...indianKeywordsByCulture,
    ...indianKeywordsByFilm,
    ...indianKeywordsBySports,
    ...indianKeywordsByGeography,
    ...indianKeywordsByLanguage,
    ...indianKeywordsByMusic,
    ...priorityKeywords
  ];

  // Fetch from Trivia API with enhanced filtering
  try {
    const triviaOpts = { ...opts, amount: opts.amount * 3 };
    const triviaQuestions = await fetchFromTriviaAPI(triviaOpts);

    const indianFiltered = triviaQuestions.filter(q => {
      const questionLower = q.questionText.toLowerCase();
      const optionsLower = q.options.map(o => o.text.toLowerCase()).join(' ');
      
      // Check for priority keywords first
      if (priorityKeywords.length > 0) {
        const hasPriority = priorityKeywords.some(keyword =>
          questionLower.includes(keyword.toLowerCase()) ||
          optionsLower.includes(keyword.toLowerCase())
        );
        if (hasPriority) return true;
      }
      
      // Then check general Indian keywords
      return allKeywords.some(keyword =>
        questionLower.includes(keyword.toLowerCase()) ||
        optionsLower.includes(keyword.toLowerCase())
      );
    });

    results.push(...indianFiltered.slice(0, opts.amount));

    if (results.length >= opts.amount) {
      return results.slice(0, opts.amount);
    }
  } catch (err) {
    console.warn('Trivia API fetch failed:', (err as Error).message);
  }

  // Fallback to OpenTDB if needed
  const remaining = opts.amount - results.length;
  if (remaining > 0) {
    try {
      const openTDBOpts = { ...opts, amount: remaining * 3 };
      const openTDBQuestions = await fetchFromOpenTDB(openTDBOpts);

      const indianFiltered = openTDBQuestions.filter(q => {
        const questionLower = q.questionText.toLowerCase();
        const optionsLower = q.options.map(o => o.text.toLowerCase()).join(' ');
        return allKeywords.some(keyword =>
          questionLower.includes(keyword.toLowerCase()) ||
          optionsLower.includes(keyword.toLowerCase())
        );
      });

      results.push(...indianFiltered.slice(0, remaining));
    } catch (err) {
      console.warn('OpenTDB fallback failed:', (err as Error).message);
    }
  }

  return results.slice(0, opts.amount);
}

export async function fetchTriviaQuestions(opts: FetchOptions): Promise<NormalizedQuestion[]> {
  try {
    if (opts.source === 'trivia-api') {
      return await fetchFromTriviaAPI(opts);
    }
    return await fetchFromOpenTDB(opts);
  } catch (err) {
    console.warn('Primary API failed, trying fallback:', (err as Error).message);
    try {
      if (opts.source === 'opentdb') {
        return await fetchFromTriviaAPI(opts);
      }
      if (opts.source === 'trivia-api') {
        return await fetchFromOpenTDB(opts);
      }
      return await fetchFromTriviaAPI(opts);
    } catch (fallbackErr) {
      throw new Error(`Both APIs failed: ${(fallbackErr as Error).message}`);
    }
  }
}
