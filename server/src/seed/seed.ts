import { connectDB } from '../config/db';
import { Category, ICategory } from '../models/Category';
import { User } from '../models/User';
import { Quiz } from '../models/Quiz';
import { Question } from '../models/Question';
import { Document, Types } from 'mongoose';

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 75);

const categories = [
  { name: 'General Knowledge', slug: 'general-knowledge', icon: '🧠', color: '#10B981' },
  { name: 'Entertainment', slug: 'entertainment', icon: '🎬', color: '#8B5CF6' },
  { name: 'Sports', slug: 'sports', icon: '🏅', color: '#F59E0B' },
  { name: 'Science & Tech', slug: 'science-tech', icon: '🔬', color: '#3B82F6' },
  { name: 'History', slug: 'history', icon: '🏺', color: '#EF4444' },
  { name: 'Geography', slug: 'geography', icon: '🌍', color: '#22C55E' },
  { name: 'Music', slug: 'music', icon: '🎵', color: '#EC4899' },
  { name: 'Movies & TV', slug: 'movies-tv', icon: '📺', color: '#14B8A6' },
  { name: 'Current Affairs', slug: 'current-affairs', icon: '🗞️', color: '#F97316' },
  { name: 'Literature', slug: 'literature', icon: '📚', color: '#8B5CF6' },
];

const seed = async () => {
  await connectDB();

  console.log('Seeding categories...');

  const insertedCategories: (Document<unknown, {}, ICategory> & ICategory & { _id: Types.ObjectId; })[] = [];
  for (const cat of categories) {
    const existing = await Category.findOne({ slug: cat.slug });
    if (existing) {
      existing.name = cat.name;
      existing.icon = cat.icon;
      existing.color = cat.color;
      existing.isActive = true;
      existing.quizCount = existing.quizCount ?? 0;
      await existing.save();
      insertedCategories.push(existing);
      continue;
    }

    const created = await Category.create({
      ...cat,
      isActive: true,
      quizCount: 0,
    });
    insertedCategories.push(created);
  }

  console.log('Seeding admin user...');

  const adminEmail = 'admin@quizmasterpro.com';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      username: 'admin',
      email: adminEmail,
      password: 'Admin@12345',
      role: 'admin',
    });
  } else {
    admin.role = 'admin';
    admin.isActive = true;
    await admin.save();
  }

  const createQuiz = async (
    title: string,
    description: string,
    categorySlug: string,
    difficulty: 'easy' | 'medium' | 'hard',
    questions: Array<{
      text: string;
      type: 'mcq' | 'true-false' | 'multi-select';
      options: { text: string; isCorrect: boolean }[];
      explanation?: string;
    }>,
    isFeatured = false
  ) => {
    const category = insertedCategories.find((c) => c.slug === categorySlug);
    if (!category) throw new Error(`Category ${categorySlug} not found`);

    const slug = slugify(title);
    let quiz = await Quiz.findOne({ slug });
    if (!quiz) {
      quiz = await Quiz.create({
        title,
        slug,
        description,
        category: category._id,
        difficulty,
        timeLimit: 30,
        passingScore: 70,
        questions: [],
        createdBy: admin._id,
        isPublished: true,
        isFeatured,
        playCount: 0,
        avgRating: 0,
      });
    } else {
      quiz.title = title;
      quiz.description = description;
      quiz.category = category._id;
      quiz.difficulty = difficulty;
      quiz.isPublished = true;
      quiz.isFeatured = isFeatured;
      await quiz.save();
    }

    const questionDocs = [];
    for (let index = 0; index < questions.length; index += 1) {
      const q = questions[index];
      const question = await Question.create({
        quiz: quiz._id,
        text: q.text,
        type: q.type,
        options: q.options,
        explanation: q.explanation,
        points: 10,
        order: index + 1,
      });
      questionDocs.push(question);
    }

    quiz.questions = questionDocs.map((q) => q._id);
    await quiz.save();

    category.quizCount = (await Quiz.countDocuments({ category: category._id })) ?? 0;
    await category.save();

    return quiz;
  };

  console.log('Seeding sample quizzes...');

  await createQuiz(
    'General Knowledge Starter',
    'A quick general knowledge quiz to test your trivia skills.',
    'general-knowledge',
    'easy',
    [
      {
        text: 'What is the capital of France?',
        type: 'mcq',
        options: [
          { text: 'Paris', isCorrect: true },
          { text: 'Rome', isCorrect: false },
          { text: 'Berlin', isCorrect: false },
          { text: 'Madrid', isCorrect: false },
        ],
        explanation: 'Paris is the capital city of France.',
      },
      {
        text: 'How many continents are there on Earth?',
        type: 'mcq',
        options: [
          { text: '5', isCorrect: false },
          { text: '6', isCorrect: false },
          { text: '7', isCorrect: true },
          { text: '8', isCorrect: false },
        ],
        explanation: 'There are seven continents on Earth.',
      },
      {
        text: 'Which planet is known as the Red Planet?',
        type: 'mcq',
        options: [
          { text: 'Venus', isCorrect: false },
          { text: 'Mars', isCorrect: true },
          { text: 'Jupiter', isCorrect: false },
          { text: 'Saturn', isCorrect: false },
        ],
        explanation: 'Mars is often called the Red Planet because of its reddish appearance.',
      },
      {
        text: 'True or False: The Great Wall of China is visible from the Moon.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: false },
          { text: 'False', isCorrect: true },
        ],
        explanation: 'The Great Wall is not visible from the Moon with the naked eye.',
      },
      {
        text: 'Which language has the most native speakers?',
        type: 'mcq',
        options: [
          { text: 'English', isCorrect: false },
          { text: 'Mandarin Chinese', isCorrect: true },
          { text: 'Hindi', isCorrect: false },
          { text: 'Spanish', isCorrect: false },
        ],
        explanation: 'Mandarin Chinese has the most native speakers in the world.',
      },
      {
        text: 'In which year did the Titanic sink?',
        type: 'mcq',
        options: [
          { text: '1905', isCorrect: false },
          { text: '1912', isCorrect: true },
          { text: '1920', isCorrect: false },
          { text: '1900', isCorrect: false },
        ],
        explanation: 'The RMS Titanic sank in 1912 after hitting an iceberg.',
      },
      {
        text: 'What is the chemical symbol for water?',
        type: 'mcq',
        options: [
          { text: 'H2O', isCorrect: true },
          { text: 'O2', isCorrect: false },
          { text: 'CO2', isCorrect: false },
          { text: 'NaCl', isCorrect: false },
        ],
        explanation: 'Water is made of two hydrogen atoms and one oxygen atom.',
      },
      {
        text: 'Which author wrote "1984"?',
        type: 'mcq',
        options: [
          { text: 'George Orwell', isCorrect: true },
          { text: 'Aldous Huxley', isCorrect: false },
          { text: 'Ray Bradbury', isCorrect: false },
          { text: 'J.R.R. Tolkien', isCorrect: false },
        ],
        explanation: 'George Orwell wrote the dystopian novel "1984".',
      },
      {
        text: 'True or False: Humans have five senses.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Traditionally, humans are said to have five senses: sight, hearing, touch, taste, and smell.',
      },
      {
        text: 'What is the tallest mountain in the world?',
        type: 'mcq',
        options: [
          { text: 'K2', isCorrect: false },
          { text: 'Mount Kilimanjaro', isCorrect: false },
          { text: 'Mount Everest', isCorrect: true },
          { text: 'Denali', isCorrect: false },
        ],
        explanation: 'Mount Everest is the highest mountain above sea level.',
      },
    ],
    true
  );

  await createQuiz(
    'Sports Showdown',
    'Test your sports knowledge across a variety of popular games.',
    'sports',
    'medium',
    [
      {
        text: 'Which country won the FIFA World Cup in 2018?',
        type: 'mcq',
        options: [
          { text: 'France', isCorrect: true },
          { text: 'Croatia', isCorrect: false },
          { text: 'Germany', isCorrect: false },
          { text: 'Brazil', isCorrect: false },
        ],
        explanation: 'France won the 2018 FIFA World Cup.',
      },
      {
        text: 'In tennis, what piece of fruit is found at the top of the men’s Wimbledon trophy?',
        type: 'mcq',
        options: [
          { text: 'Apple', isCorrect: false },
          { text: 'Pineapple', isCorrect: true },
          { text: 'Orange', isCorrect: false },
          { text: 'Banana', isCorrect: false },
        ],
        explanation: 'A pineapple is shown atop the Wimbledon men’s singles trophy.',
      },
      {
        text: 'How many players are on the field for each soccer team during a match?',
        type: 'mcq',
        options: [
          { text: '9', isCorrect: false },
          { text: '10', isCorrect: false },
          { text: '11', isCorrect: true },
          { text: '12', isCorrect: false },
        ],
        explanation: 'Each soccer team fields 11 players.',
      },
      {
        text: 'True or False: Michael Jordan played for the Los Angeles Lakers.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: false },
          { text: 'False', isCorrect: true },
        ],
        explanation: 'Michael Jordan played for the Chicago Bulls and Washington Wizards.',
      },
      {
        text: 'How long is an Olympic swimming pool in meters?',
        type: 'mcq',
        options: [
          { text: '25', isCorrect: false },
          { text: '50', isCorrect: true },
          { text: '100', isCorrect: false },
          { text: '200', isCorrect: false },
        ],
        explanation: 'An Olympic-size pool is 50 meters long.',
      },
      {
        text: 'Which NBA team has the most championships?',
        type: 'mcq',
        options: [
          { text: 'Chicago Bulls', isCorrect: false },
          { text: 'Boston Celtics', isCorrect: true },
          { text: 'Los Angeles Lakers', isCorrect: false },
          { text: 'Golden State Warriors', isCorrect: false },
        ],
        explanation: 'The Boston Celtics have the most NBA championships.',
      },
      {
        text: 'Which country hosted the first modern Olympic Games in 1896?',
        type: 'mcq',
        options: [
          { text: 'France', isCorrect: false },
          { text: 'Greece', isCorrect: true },
          { text: 'United Kingdom', isCorrect: false },
          { text: 'USA', isCorrect: false },
        ],
        explanation: 'The first modern Olympics were held in Athens, Greece.',
      },
      {
        text: 'True or False: In golf, a score of 1 under par is called a birdie.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'A birdie is one stroke under par.',
      },
      {
        text: 'In baseball, how many strikes result in an out?',
        type: 'mcq',
        options: [
          { text: '2', isCorrect: false },
          { text: '3', isCorrect: true },
          { text: '4', isCorrect: false },
          { text: '5', isCorrect: false },
        ],
        explanation: 'Three strikes result in an out.',
      },
      {
        text: 'Which athlete has won the most Olympic gold medals?',
        type: 'mcq',
        options: [
          { text: 'Usain Bolt', isCorrect: false },
          { text: 'Michael Phelps', isCorrect: true },
          { text: 'Larisa Latynina', isCorrect: false },
          { text: 'Simone Biles', isCorrect: false },
        ],
        explanation: 'Michael Phelps holds the record for most Olympic gold medals.',
      },
    ]
  );

  await createQuiz(
    'Entertainment Trivia',
    'A fun trivia quiz covering movies, music, and TV shows.',
    'entertainment',
    'easy',
    [
      {
        text: 'Which movie features the quote "I`ll be back"?',
        type: 'mcq',
        options: [
          { text: 'Terminator', isCorrect: true },
          { text: 'Die Hard', isCorrect: false },
          { text: 'Predator', isCorrect: false },
          { text: 'RoboCop', isCorrect: false },
        ],
        explanation: 'The line is from The Terminator.',
      },
      {
        text: 'Who is the lead singer of the band Coldplay?',
        type: 'mcq',
        options: [
          { text: 'Bono', isCorrect: false },
          { text: 'Chris Martin', isCorrect: true },
          { text: 'Eddie Vedder', isCorrect: false },
          { text: 'Dave Grohl', isCorrect: false },
        ],
        explanation: 'Chris Martin is the lead singer of Coldplay.',
      },
      {
        text: 'True or False: "Friends" was set in New York City.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'The show is set in New York City.',
      },
      {
        text: 'Which actor plays Iron Man in the Marvel Cinematic Universe?',
        type: 'mcq',
        options: [
          { text: 'Chris Evans', isCorrect: false },
          { text: 'Robert Downey Jr.', isCorrect: true },
          { text: 'Chris Hemsworth', isCorrect: false },
          { text: 'Mark Ruffalo', isCorrect: false },
        ],
        explanation: 'Robert Downey Jr. portrays Tony Stark/Iron Man.',
      },
      {
        text: 'Which singer released the album "25" in 2015?',
        type: 'mcq',
        options: [
          { text: 'Adele', isCorrect: true },
          { text: 'Taylor Swift', isCorrect: false },
          { text: 'Beyoncé', isCorrect: false },
          { text: 'Katy Perry', isCorrect: false },
        ],
        explanation: 'Adele released the album "25" in 2015.',
      },
      {
        text: 'True or False: The Beatles originally formed in Liverpool.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'The Beatles formed in Liverpool, England.',
      },
      {
        text: 'Which movie won Best Picture at the 2020 Academy Awards?',
        type: 'mcq',
        options: [
          { text: 'Parasite', isCorrect: true },
          { text: '1917', isCorrect: false },
          { text: 'Joker', isCorrect: false },
          { text: 'Once Upon a Time in Hollywood', isCorrect: false },
        ],
        explanation: 'Parasite won Best Picture at the 2020 Oscars.',
      },
      {
        text: 'Who played Jack Dawson in "Titanic"?',
        type: 'mcq',
        options: [
          { text: 'Leonardo DiCaprio', isCorrect: true },
          { text: 'Brad Pitt', isCorrect: false },
          { text: 'Tom Cruise', isCorrect: false },
          { text: 'Matt Damon', isCorrect: false },
        ],
        explanation: 'Leonardo DiCaprio played Jack Dawson.',
      },
      {
        text: 'True or False: "Breaking Bad" is set in Albuquerque, New Mexico.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'The show is set in Albuquerque, New Mexico.',
      },
      {
        text: 'Which TV series features a chemistry teacher turned meth manufacturer?',
        type: 'mcq',
        options: [
          { text: 'The Sopranos', isCorrect: false },
          { text: 'Breaking Bad', isCorrect: true },
          { text: 'Mad Men', isCorrect: false },
          { text: 'The Wire', isCorrect: false },
        ],
        explanation: 'This describes Walter White in "Breaking Bad".',
      },
    ]
  );

  // Science & Tech quizzes
  await createQuiz(
    'AI and Machine Learning Basics',
    'Learn about artificial intelligence and machine learning concepts.',
    'science-tech',
    'hard',
    [
      {
        text: 'What does AI stand for?',
        type: 'mcq',
        options: [
          { text: 'Artificial Intelligence', isCorrect: true },
          { text: 'Automated Interface', isCorrect: false },
          { text: 'Algorithm Indexing', isCorrect: false },
          { text: 'Adaptive Intelligence', isCorrect: false },
        ],
        explanation: 'AI stands for Artificial Intelligence.',
      },
      {
        text: 'Who is known as the father of computers?',
        type: 'mcq',
        options: [
          { text: 'Alan Turing', isCorrect: false },
          { text: 'Charles Babbage', isCorrect: true },
          { text: 'Steve Jobs', isCorrect: false },
          { text: 'Bill Gates', isCorrect: false },
        ],
        explanation: 'Charles Babbage is considered the father of computers.',
      },
      {
        text: 'What year was the internet invented?',
        type: 'mcq',
        options: [
          { text: '1969', isCorrect: true },
          { text: '1975', isCorrect: false },
          { text: '1985', isCorrect: false },
          { text: '1995', isCorrect: false },
        ],
        explanation: 'The Internet (ARPANET) was invented in 1969.',
      },
      {
        text: 'True or False: Python is a programming language.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Python is a popular programming language.',
      },
      {
        text: 'What is the smallest unit of data in computing?',
        type: 'mcq',
        options: [
          { text: 'Byte', isCorrect: false },
          { text: 'Bit', isCorrect: true },
          { text: 'Kilobyte', isCorrect: false },
          { text: 'Megabyte', isCorrect: false },
        ],
        explanation: 'A bit is the smallest unit of data in computing.',
      },
      {
        text: 'Who invented the World Wide Web?',
        type: 'mcq',
        options: [
          { text: 'Steve Jobs', isCorrect: false },
          { text: 'Tim Berners-Lee', isCorrect: true },
          { text: 'Linus Torvalds', isCorrect: false },
          { text: 'Richard Stallman', isCorrect: false },
        ],
        explanation: 'Tim Berners-Lee invented the World Wide Web.',
      },
      {
        text: 'What does JSON stand for?',
        type: 'mcq',
        options: [
          { text: 'JavaScript Object Notation', isCorrect: true },
          { text: 'Java Standard Output Network', isCorrect: false },
          { text: 'JavaScript Operational Network', isCorrect: false },
          { text: 'Java System Object Name', isCorrect: false },
        ],
        explanation: 'JSON stands for JavaScript Object Notation.',
      },
      {
        text: 'True or False: RAM is permanent storage.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: false },
          { text: 'False', isCorrect: true },
        ],
        explanation: 'RAM (Random Access Memory) is temporary storage.',
      },
      {
        text: 'What is the speed of light?',
        type: 'mcq',
        options: [
          { text: '300,000 km/s', isCorrect: true },
          { text: '150,000 km/s', isCorrect: false },
          { text: '450,000 km/s', isCorrect: false },
          { text: '600,000 km/s', isCorrect: false },
        ],
        explanation: 'The speed of light is approximately 300,000 km per second.',
      },
      {
        text: 'What does API stand for?',
        type: 'mcq',
        options: [
          { text: 'Application Programming Interface', isCorrect: true },
          { text: 'Advanced Programming Integration', isCorrect: false },
          { text: 'Automated Process Interface', isCorrect: false },
          { text: 'Application Process Integration', isCorrect: false },
        ],
        explanation: 'API stands for Application Programming Interface.',
      },
    ]
  );

  // History quiz
  await createQuiz(
    'World History Essentials',
    'Test your knowledge of important historical events.',
    'history',
    'medium',
    [
      {
        text: 'In which year did World War II end?',
        type: 'mcq',
        options: [
          { text: '1943', isCorrect: false },
          { text: '1944', isCorrect: false },
          { text: '1945', isCorrect: true },
          { text: '1946', isCorrect: false },
        ],
        explanation: 'World War II ended in 1945.',
      },
      {
        text: 'Who was the first President of the United States?',
        type: 'mcq',
        options: [
          { text: 'Thomas Jefferson', isCorrect: false },
          { text: 'George Washington', isCorrect: true },
          { text: 'John Adams', isCorrect: false },
          { text: 'James Madison', isCorrect: false },
        ],
        explanation: 'George Washington was the first U.S. President.',
      },
      {
        text: 'In which year did the Titanic sink?',
        type: 'mcq',
        options: [
          { text: '1910', isCorrect: false },
          { text: '1912', isCorrect: true },
          { text: '1915', isCorrect: false },
          { text: '1920', isCorrect: false },
        ],
        explanation: 'The Titanic sank in 1912.',
      },
      {
        text: 'True or False: The Roman Empire fell in 476 AD.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'The Western Roman Empire fell in 476 AD.',
      },
      {
        text: 'Who was the founder of the Ottoman Empire?',
        type: 'mcq',
        options: [
          { text: 'Mehmed II', isCorrect: false },
          { text: 'Osman I', isCorrect: true },
          { text: 'Suleiman I', isCorrect: false },
          { text: 'Murad I', isCorrect: false },
        ],
        explanation: 'Osman I founded the Ottoman Empire.',
      },
      {
        text: 'In which year did the Berlin Wall fall?',
        type: 'mcq',
        options: [
          { text: '1987', isCorrect: false },
          { text: '1988', isCorrect: false },
          { text: '1989', isCorrect: true },
          { text: '1990', isCorrect: false },
        ],
        explanation: 'The Berlin Wall fell in 1989.',
      },
      {
        text: 'Who signed the Declaration of Independence?',
        type: 'mcq',
        options: [
          { text: 'Benjamin Franklin', isCorrect: true },
          { text: 'George Washington', isCorrect: false },
          { text: 'Alexander Hamilton', isCorrect: false },
          { text: 'James Monroe', isCorrect: false },
        ],
        explanation: 'Benjamin Franklin was one of the signers of the Declaration of Independence.',
      },
      {
        text: 'True or False: Napoleon was born in France.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: false },
          { text: 'False', isCorrect: true },
        ],
        explanation: 'Napoleon was born in Corsica, not France.',
      },
      {
        text: 'What year did India gain independence?',
        type: 'mcq',
        options: [
          { text: '1945', isCorrect: false },
          { text: '1947', isCorrect: true },
          { text: '1950', isCorrect: false },
          { text: '1952', isCorrect: false },
        ],
        explanation: 'India gained independence in 1947.',
      },
      {
        text: 'Who was the first Emperor of Rome?',
        type: 'mcq',
        options: [
          { text: 'Julius Caesar', isCorrect: false },
          { text: 'Augustus', isCorrect: true },
          { text: 'Tiberius', isCorrect: false },
          { text: 'Caligula', isCorrect: false },
        ],
        explanation: 'Augustus was the first Emperor of Rome.',
      },
    ]
  );

  // Geography quiz
  await createQuiz(
    'Geography Mastery',
    'Challenge your geographical knowledge with this comprehensive quiz.',
    'geography',
    'medium',
    [
      {
        text: 'What is the capital of Australia?',
        type: 'mcq',
        options: [
          { text: 'Sydney', isCorrect: false },
          { text: 'Melbourne', isCorrect: false },
          { text: 'Canberra', isCorrect: true },
          { text: 'Brisbane', isCorrect: false },
        ],
        explanation: 'Canberra is the capital of Australia.',
      },
      {
        text: 'Which is the largest ocean on Earth?',
        type: 'mcq',
        options: [
          { text: 'Atlantic Ocean', isCorrect: false },
          { text: 'Pacific Ocean', isCorrect: true },
          { text: 'Indian Ocean', isCorrect: false },
          { text: 'Arctic Ocean', isCorrect: false },
        ],
        explanation: 'The Pacific Ocean is the largest ocean.',
      },
      {
        text: 'True or False: The Sahara is the largest desert.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'The Sahara is the largest hot desert.',
      },
      {
        text: 'What is the capital of Brazil?',
        type: 'mcq',
        options: [
          { text: 'Rio de Janeiro', isCorrect: false },
          { text: 'Brasília', isCorrect: true },
          { text: 'Salvador', isCorrect: false },
          { text: 'São Paulo', isCorrect: false },
        ],
        explanation: 'Brasília is the capital of Brazil.',
      },
      {
        text: 'Which river is the longest in the world?',
        type: 'mcq',
        options: [
          { text: 'Amazon', isCorrect: false },
          { text: 'Nile', isCorrect: true },
          { text: 'Yangtze', isCorrect: false },
          { text: 'Mississippi', isCorrect: false },
        ],
        explanation: 'The Nile River is the longest in the world.',
      },
      {
        text: 'What is the capital of Switzerland?',
        type: 'mcq',
        options: [
          { text: 'Zurich', isCorrect: false },
          { text: 'Geneva', isCorrect: false },
          { text: 'Bern', isCorrect: true },
          { text: 'Lucerne', isCorrect: false },
        ],
        explanation: 'Bern is the capital of Switzerland.',
      },
      {
        text: 'True or False: Mount Kilimanjaro is the tallest mountain in Africa.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Mount Kilimanjaro is the tallest mountain in Africa.',
      },
      {
        text: 'Which country has the most islands?',
        type: 'mcq',
        options: [
          { text: 'Norway', isCorrect: false },
          { text: 'Sweden', isCorrect: true },
          { text: 'Finland', isCorrect: false },
          { text: 'Denmark', isCorrect: false },
        ],
        explanation: 'Sweden has over 267,570 islands, the most in the world.',
      },
      {
        text: 'What is the capital of Egypt?',
        type: 'mcq',
        options: [
          { text: 'Alexandria', isCorrect: false },
          { text: 'Cairo', isCorrect: true },
          { text: 'Giza', isCorrect: false },
          { text: 'Heliopolis', isCorrect: false },
        ],
        explanation: 'Cairo is the capital of Egypt.',
      },
      {
        text: 'Which is the smallest country in the world?',
        type: 'mcq',
        options: [
          { text: 'Monaco', isCorrect: false },
          { text: 'Liechtenstein', isCorrect: false },
          { text: 'Vatican City', isCorrect: true },
          { text: 'San Marino', isCorrect: false },
        ],
        explanation: 'Vatican City is the smallest country in the world.',
      },
    ]
  );

  await createQuiz(
    'Music Legends',
    'Identify the artists and songs that shaped modern music.',
    'music',
    'easy',
    [
      {
        text: 'Who sang the hit song "Billie Jean"?',
        type: 'mcq',
        options: [
          { text: 'Michael Jackson', isCorrect: true },
          { text: 'Prince', isCorrect: false },
          { text: 'Madonna', isCorrect: false },
          { text: 'George Michael', isCorrect: false },
        ],
        explanation: 'Michael Jackson performed "Billie Jean".',
      },
      {
        text: 'Which band released the album "Abbey Road"?',
        type: 'mcq',
        options: [
          { text: 'The Beatles', isCorrect: true },
          { text: 'The Rolling Stones', isCorrect: false },
          { text: 'The Who', isCorrect: false },
          { text: 'Pink Floyd', isCorrect: false },
        ],
        explanation: 'The Beatles released "Abbey Road".',
      },
      {
        text: 'True or False: Freddie Mercury was the lead singer of Queen.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Freddie Mercury was the lead singer of Queen.',
      },
      {
        text: 'Which artist is known as the "King of Pop"?',
        type: 'mcq',
        options: [
          { text: 'Elvis Presley', isCorrect: false },
          { text: 'Michael Jackson', isCorrect: true },
          { text: 'Prince', isCorrect: false },
          { text: 'Justin Timberlake', isCorrect: false },
        ],
        explanation: 'Michael Jackson is known as the "King of Pop".',
      },
      {
        text: 'Which singer released the album "25" in 2015?',
        type: 'mcq',
        options: [
          { text: 'Adele', isCorrect: true },
          { text: 'Taylor Swift', isCorrect: false },
          { text: 'Beyoncé', isCorrect: false },
          { text: 'Katy Perry', isCorrect: false },
        ],
        explanation: 'Adele released the album "25" in 2015.',
      },
      {
        text: 'True or False: The song "Purple Rain" was performed by Prince.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Prince performed "Purple Rain".',
      },
      {
        text: 'Which artist was featured on the song "Under Pressure" with Queen?',
        type: 'mcq',
        options: [
          { text: 'David Bowie', isCorrect: true },
          { text: 'Elton John', isCorrect: false },
          { text: 'Freddie Mercury', isCorrect: false },
          { text: 'Paul McCartney', isCorrect: false },
        ],
        explanation: 'Queen collaborated with David Bowie on "Under Pressure".',
      },
      {
        text: 'Which singer is known for the song "Shape of You"?',
        type: 'mcq',
        options: [
          { text: 'Ed Sheeran', isCorrect: true },
          { text: 'Shawn Mendes', isCorrect: false },
          { text: 'Sam Smith', isCorrect: false },
          { text: 'Bruno Mars', isCorrect: false },
        ],
        explanation: 'Ed Sheeran sang "Shape of You".',
      },
      {
        text: 'True or False: Beyoncé was a member of Destiny’s Child.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Beyoncé was part of Destiny’s Child.',
      },
      {
        text: 'Which musical instrument does a drummer play?',
        type: 'mcq',
        options: [
          { text: 'Guitar', isCorrect: false },
          { text: 'Drums', isCorrect: true },
          { text: 'Piano', isCorrect: false },
          { text: 'Saxophone', isCorrect: false },
        ],
        explanation: 'A drummer plays the drums.',
      },
    ]
  );

  await createQuiz(
    'Movies & TV Classics',
    'Test your knowledge of famous movies and television shows.',
    'movies-tv',
    'medium',
    [
      {
        text: 'Which movie features the quote "May the Force be with you"?',
        type: 'mcq',
        options: [
          { text: 'Star Wars', isCorrect: true },
          { text: 'Star Trek', isCorrect: false },
          { text: 'The Matrix', isCorrect: false },
          { text: 'Blade Runner', isCorrect: false },
        ],
        explanation: 'The quote is from Star Wars.',
      },
      {
        text: 'Who played Jack Dawson in "Titanic"?',
        type: 'mcq',
        options: [
          { text: 'Leonardo DiCaprio', isCorrect: true },
          { text: 'Brad Pitt', isCorrect: false },
          { text: 'Tom Cruise', isCorrect: false },
          { text: 'Matt Damon', isCorrect: false },
        ],
        explanation: 'Leonardo DiCaprio played Jack Dawson in Titanic.',
      },
      {
        text: 'True or False: "Breaking Bad" is set in Albuquerque, New Mexico.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Breaking Bad is set in Albuquerque.',
      },
      {
        text: 'Which TV series features a chemistry teacher turned meth manufacturer?',
        type: 'mcq',
        options: [
          { text: 'The Sopranos', isCorrect: false },
          { text: 'Breaking Bad', isCorrect: true },
          { text: 'Mad Men', isCorrect: false },
          { text: 'The Wire', isCorrect: false },
        ],
        explanation: 'Breaking Bad centers on Walter White.',
      },
      {
        text: 'Which movie won Best Picture at the 2020 Academy Awards?',
        type: 'mcq',
        options: [
          { text: 'Parasite', isCorrect: true },
          { text: '1917', isCorrect: false },
          { text: 'Joker', isCorrect: false },
          { text: 'Once Upon a Time in Hollywood', isCorrect: false },
        ],
        explanation: 'Parasite won Best Picture in 2020.',
      },
      {
        text: 'True or False: Indiana Jones is a character played by Harrison Ford.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Indiana Jones is played by Harrison Ford.',
      },
      {
        text: 'Which fictional school is attended by Harry Potter?',
        type: 'mcq',
        options: [
          { text: 'Hogwarts', isCorrect: true },
          { text: 'Beauxbatons', isCorrect: false },
          { text: 'Durmstrang', isCorrect: false },
          { text: 'Ilvermorny', isCorrect: false },
        ],
        explanation: 'Harry Potter attends Hogwarts School of Witchcraft and Wizardry.',
      },
      {
        text: 'True or False: Darth Vader is Luke Skywalker’s father.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Darth Vader is Luke Skywalker’s father.',
      },
      {
        text: 'Which series includes the character Walter White?',
        type: 'mcq',
        options: [
          { text: 'Breaking Bad', isCorrect: true },
          { text: 'Better Call Saul', isCorrect: false },
          { text: 'Ozark', isCorrect: false },
          { text: 'Narcos', isCorrect: false },
        ],
        explanation: 'Walter White is a main character in Breaking Bad.',
      },
      {
        text: 'Which show stars a group of friends in New York City?',
        type: 'mcq',
        options: [
          { text: 'Friends', isCorrect: true },
          { text: 'How I Met Your Mother', isCorrect: false },
          { text: 'Seinfeld', isCorrect: false },
          { text: 'The Office', isCorrect: false },
        ],
        explanation: 'Friends is about a group of friends living in New York City.',
      },
    ]
  );

  await createQuiz(
    'Current Affairs Roundup',
    'Stay updated with recent global events and headlines.',
    'current-affairs',
    'hard',
    [
      {
        text: 'Which city hosted the COP26 climate summit in 2021?',
        type: 'mcq',
        options: [
          { text: 'Glasgow', isCorrect: true },
          { text: 'Paris', isCorrect: false },
          { text: 'Madrid', isCorrect: false },
          { text: 'Tokyo', isCorrect: false },
        ],
        explanation: 'COP26 was held in Glasgow in 2021.',
      },
      {
        text: 'True or False: The UK left the European Union in 2020.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'The UK officially left the EU in January 2020.',
      },
      {
        text: 'Which country hosted the G20 Summit in 2023?',
        type: 'mcq',
        options: [
          { text: 'India', isCorrect: true },
          { text: 'China', isCorrect: false },
          { text: 'Brazil', isCorrect: false },
          { text: 'Japan', isCorrect: false },
        ],
        explanation: 'India hosted the G20 Summit in 2023.',
      },
      {
        text: 'Which organization provides daily updates on COVID-19 globally?',
        type: 'mcq',
        options: [
          { text: 'World Health Organization', isCorrect: true },
          { text: 'United Nations', isCorrect: false },
          { text: 'World Bank', isCorrect: false },
          { text: 'IMF', isCorrect: false },
        ],
        explanation: 'The WHO tracks and updates global COVID-19 data.',
      },
      {
        text: 'True or False: Inflation refers to a general rise in prices.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Inflation is a broad increase in prices across an economy.',
      },
      {
        text: 'Which country launched the James Webb Space Telescope?',
        type: 'mcq',
        options: [
          { text: 'USA', isCorrect: true },
          { text: 'Russia', isCorrect: false },
          { text: 'China', isCorrect: false },
          { text: 'India', isCorrect: false },
        ],
        explanation: 'The Webb Telescope was launched by NASA from French Guiana.',
      },
      {
        text: 'Which treaty aims to limit global warming to 1.5°C above pre-industrial levels?',
        type: 'mcq',
        options: [
          { text: 'Paris Agreement', isCorrect: true },
          { text: 'Geneva Convention', isCorrect: false },
          { text: 'Kyoto Protocol', isCorrect: false },
          { text: 'Montreal Protocol', isCorrect: false },
        ],
        explanation: 'The Paris Agreement targets global warming limits.',
      },
      {
        text: 'True or False: Electric vehicles are seen as a tool for reducing emissions.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'EVs are promoted to reduce transport emissions.',
      },
      {
        text: 'Which body regulates interest rates in the United States?',
        type: 'mcq',
        options: [
          { text: 'Federal Reserve', isCorrect: true },
          { text: 'World Bank', isCorrect: false },
          { text: 'IMF', isCorrect: false },
          { text: 'Treasury Department', isCorrect: false },
        ],
        explanation: 'The Federal Reserve sets U.S. monetary policy and interest rates.',
      },
      {
        text: 'Which initiative focuses on global digital connectivity and infrastructure?',
        type: 'mcq',
        options: [
          { text: 'Digital India', isCorrect: false },
          { text: 'Smart Cities', isCorrect: false },
          { text: 'Belt and Road Initiative', isCorrect: false },
          { text: 'Global Digital Compact', isCorrect: true },
        ],
        explanation: 'The Global Digital Compact addresses digital cooperation.',
      },
    ]
  );

  await createQuiz(
    'Literature Classics',
    'A quiz on famous authors, novels, and literary landmarks.',
    'literature',
    'medium',
    [
      {
        text: 'Who wrote "Pride and Prejudice"?',
        type: 'mcq',
        options: [
          { text: 'Jane Austen', isCorrect: true },
          { text: 'Charlotte Brontë', isCorrect: false },
          { text: 'Mary Shelley', isCorrect: false },
          { text: 'Virginia Woolf', isCorrect: false },
        ],
        explanation: 'Jane Austen wrote "Pride and Prejudice".',
      },
      {
        text: 'True or False: "1984" was written by George Orwell.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'George Orwell is the author of "1984".',
      },
      {
        text: 'Which fictional detective was created by Arthur Conan Doyle?',
        type: 'mcq',
        options: [
          { text: 'Sherlock Holmes', isCorrect: true },
          { text: 'Hercule Poirot', isCorrect: false },
          { text: 'Philip Marlowe', isCorrect: false },
          { text: 'Nancy Drew', isCorrect: false },
        ],
        explanation: 'Sherlock Holmes was created by Arthur Conan Doyle.',
      },
      {
        text: 'Who wrote the play "Romeo and Juliet"?',
        type: 'mcq',
        options: [
          { text: 'William Shakespeare', isCorrect: true },
          { text: 'Christopher Marlowe', isCorrect: false },
          { text: 'Ben Jonson', isCorrect: false },
          { text: 'John Webster', isCorrect: false },
        ],
        explanation: 'William Shakespeare wrote "Romeo and Juliet".',
      },
      {
        text: 'True or False: "Moby Dick" is a novel about a giant whale.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: '"Moby Dick" is about Captain Ahab pursuing a giant whale.',
      },
      {
        text: 'Which novel features the character Atticus Finch?',
        type: 'mcq',
        options: [
          { text: 'To Kill a Mockingbird', isCorrect: true },
          { text: 'The Great Gatsby', isCorrect: false },
          { text: 'Of Mice and Men', isCorrect: false },
          { text: 'The Catcher in the Rye', isCorrect: false },
        ],
        explanation: 'Atticus Finch appears in "To Kill a Mockingbird".',
      },
      {
        text: 'True or False: "The Hobbit" was written by J.R.R. Tolkien.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'J.R.R. Tolkien wrote "The Hobbit".',
      },
      {
        text: 'What is the name of the wizard school in Harry Potter?',
        type: 'mcq',
        options: [
          { text: 'Hogwarts', isCorrect: true },
          { text: 'Durmstrang', isCorrect: false },
          { text: 'Beauxbatons', isCorrect: false },
          { text: 'Ilvermorny', isCorrect: false },
        ],
        explanation: 'Harry Potter attends Hogwarts School of Witchcraft and Wizardry.',
      },
      {
        text: 'Which author created the character Elizabeth Bennet?',
        type: 'mcq',
        options: [
          { text: 'Jane Austen', isCorrect: true },
          { text: 'Charlotte Brontë', isCorrect: false },
          { text: 'Emily Brontë', isCorrect: false },
          { text: 'Louisa May Alcott', isCorrect: false },
        ],
        explanation: 'Elizabeth Bennet is a character from Jane Austen’s "Pride and Prejudice".',
      },
      {
        text: 'True or False: "The Odyssey" was written by Homer.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Homer is traditionally credited with writing "The Odyssey".',
      },
    ]
  );

  await createQuiz(
    'Tech Trends',
    'Quiz your knowledge of modern science and technology breakthroughs.',
    'science-tech',
    'hard',
    [
      {
        text: 'What does CPU stand for?',
        type: 'mcq',
        options: [
          { text: 'Central Processing Unit', isCorrect: true },
          { text: 'Computer Performance Unit', isCorrect: false },
          { text: 'Central Power Unit', isCorrect: false },
          { text: 'Computer Processing Utility', isCorrect: false },
        ],
        explanation: 'CPU stands for Central Processing Unit.',
      },
      {
        text: 'True or False: 5G is the fifth generation of mobile network technology.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: '5G is the fifth generation of mobile network technology.',
      },
      {
        text: 'Which technology is used to power cryptocurrencies like Bitcoin?',
        type: 'mcq',
        options: [
          { text: 'Blockchain', isCorrect: true },
          { text: 'Machine Learning', isCorrect: false },
          { text: 'Cloud Computing', isCorrect: false },
          { text: 'Internet of Things', isCorrect: false },
        ],
        explanation: 'Bitcoin and other cryptocurrencies use blockchain technology.',
      },
      {
        text: 'Which company developed the iPhone?',
        type: 'mcq',
        options: [
          { text: 'Apple', isCorrect: true },
          { text: 'Samsung', isCorrect: false },
          { text: 'Google', isCorrect: false },
          { text: 'Microsoft', isCorrect: false },
        ],
        explanation: 'Apple developed the iPhone.',
      },
      {
        text: 'True or False: Machine learning is a subset of artificial intelligence.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Machine learning is a subset of AI.',
      },
      {
        text: 'What does IoT stand for?',
        type: 'mcq',
        options: [
          { text: 'Internet of Things', isCorrect: true },
          { text: 'Internet of Technology', isCorrect: false },
          { text: 'Integration of Things', isCorrect: false },
          { text: 'Information on Technology', isCorrect: false },
        ],
        explanation: 'IoT stands for Internet of Things.',
      },
      {
        text: 'True or False: Quantum computing uses quantum bits called qubits.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Quantum computing uses qubits.',
      },
      {
        text: 'Which company created the search engine Google?',
        type: 'mcq',
        options: [
          { text: 'Google LLC', isCorrect: true },
          { text: 'Microsoft', isCorrect: false },
          { text: 'Yahoo', isCorrect: false },
          { text: 'Bing', isCorrect: false },
        ],
        explanation: 'Google LLC created Google search.',
      },
      {
        text: 'Which technology is widely used to deliver streaming video content?',
        type: 'mcq',
        options: [
          { text: 'CDN', isCorrect: true },
          { text: 'VPN', isCorrect: false },
          { text: 'IoT', isCorrect: false },
          { text: 'GPS', isCorrect: false },
        ],
        explanation: 'Content Delivery Networks (CDNs) deliver streaming video.',
      },
      {
        text: 'True or False: The first successful social network was called Friendster.',
        type: 'true-false',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: 'Friendster was one of the earliest successful social networks.',
      },
    ]
  );

  console.log('✅ Seed complete');
  process.exit(0);
};

seed().catch((error) => {
  console.error('Seeding failed', error);
  process.exit(1);
});
