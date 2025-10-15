import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Message } from '../models/message.model';
import { CreateMessageDto } from '../models/create-message.model';

@Injectable({
  providedIn: 'root'
})
export class MessageService {
  private apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) {}

  // Modified sendMessage: Simplified for agency admin
  sendMessage(message: CreateMessageDto): Observable<Message> {
    // For agency admins, the backend automatically sets the super admin as recipient.
    // For clients/super admins, destinataireId (and optionally agenceId) should be provided by the frontend.
    // So, we just send the message as is, and the backend handles the recipient logic.
    return this.http.post<Message>(`${this.apiUrl}/messages`, message);
  }

  // Get sent messages
  getSentMessages(): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/messages/sent`);
  }

  // Get received messages
  getReceivedMessages(): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/messages/received`);
  }

  // Get conversation thread
  getConversation(messageId: string): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/messages/conversation/${messageId}`);
  }

  // Get agency messages (for agency admins)
  getAgencyMessages(): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/messages/agency-messages`);
  }

  // Get super admin messages
  getSuperAdminMessages(): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/messages/super-admin-messages`);
  }

  // These methods might still be needed by other components, so keeping them.
  // If not, they can be removed in a later step based on usage analysis.
  getAgencyAdmins(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/users?role=admin_agence`);
  }

  getAgencies(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/agence`);
  }

  getUnreadMessageCount(): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${this.apiUrl}/messages/unread/count`);
  }
} 