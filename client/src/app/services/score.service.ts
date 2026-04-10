import { Injectable, signal } from '@angular/core';

export interface AnswerState {
  questionId: string;
  selected: string[];
  timeTaken: number;
}

export interface PlayState {
  quizId: string;
  startedAt: number;
  currentQuestionIndex: number;
  answers: AnswerState[];
}

@Injectable({ providedIn: 'root' })
export class ScoreService {
  private state = signal<PlayState | null>(null);

  start(quizId: string): void {
    this.state.set({
      quizId,
      startedAt: Date.now(),
      currentQuestionIndex: 0,
      answers: [],
    });
    sessionStorage.setItem('quizState', JSON.stringify(this.state()));
  }

  load(): void {
    const raw = sessionStorage.getItem('quizState');
    if (!raw) return;
    try {
      this.state.set(JSON.parse(raw));
    } catch {
      sessionStorage.removeItem('quizState');
    }
  }

  setAnswer(answer: AnswerState): void {
    const current = this.state();
    if (!current) return;
    const existingIndex = current.answers.findIndex((a) => a.questionId === answer.questionId);
    const nextAnswers = [...current.answers];

    if (existingIndex >= 0) {
      nextAnswers[existingIndex] = answer;
    } else {
      nextAnswers.push(answer);
    }

    this.state.set({ ...current, answers: nextAnswers });
    sessionStorage.setItem('quizState', JSON.stringify(this.state()));
  }

  setCurrentQuestion(index: number): void {
    const current = this.state();
    if (!current) return;
    this.state.set({ ...current, currentQuestionIndex: index });
    sessionStorage.setItem('quizState', JSON.stringify(this.state()));
  }

  clear(): void {
    this.state.set(null);
    sessionStorage.removeItem('quizState');
  }

  get current() {
    return this.state.asReadonly();
  }
}
