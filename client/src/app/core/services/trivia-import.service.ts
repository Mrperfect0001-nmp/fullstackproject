import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ImportCriteria,
  PreviewResponse,
  SaveResponse,
  GenerateQuizDto,
  GenerateQuizResponse,
} from '../models/trivia-import.model';

@Injectable({ providedIn: 'root' })
export class TriviaImportService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  preview(criteria: ImportCriteria): Observable<PreviewResponse> {
    return this.http.post<PreviewResponse>(`${this.base}/admin/import/preview`, criteria);
  }

  save(quizId: string, questions: any[]): Observable<SaveResponse> {
    return this.http.post<SaveResponse>(`${this.base}/admin/import/save`, {
      quizId,
      questions,
    });
  }

  generateQuiz(dto: GenerateQuizDto): Observable<GenerateQuizResponse> {
    return this.http.post<GenerateQuizResponse>(`${this.base}/admin/import/generate-quiz`, dto);
  }
}
