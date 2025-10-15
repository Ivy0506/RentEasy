import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, forkJoin } from 'rxjs';
import { Message, CreateMessageDto } from '../models/message.model';
import { environment } from '../../environments/environment';
import { tap, catchError, map, switchMap } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class MessageService {
  private apiUrl = `${environment.apiUrl}/messages`;
  private userApiUrl = `${environment.apiUrl}/users`;
  private unreadMessageCountSubject = new BehaviorSubject<number>(0);
  unreadCount$ = this.unreadMessageCountSubject.asObservable();

  constructor(private http: HttpClient) { 
    // Trivial change to force re-evaluation
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  public updateUnreadMessageCount() {
    // This method would ideally call a backend endpoint to get the actual unread count
    // For now, we'll just re-evaluate based on fetched messages or a dummy value
    // You might want to implement a dedicated endpoint like /messages/unread-count
    console.log('Updating unread message count (placeholder)');
    // Placeholder: You'd fetch the actual count from backend here
    // For now, let's assume 0, or calculate based on loaded messages if feasible
    // A real implementation would involve fetching from an API endpoint, e.g.:
    // this.http.get<number>(`${this.apiUrl}/unread-count`, { headers: this.getHeaders() }).subscribe(
    //   count => this.unreadMessageCountSubject.next(count),
    //   error => console.error('Error fetching unread message count:', error)
    // );
    this.unreadMessageCountSubject.next(0); // For now, setting to 0 as a placeholder
  }

  sendNewMessage(messageDto: CreateMessageDto): Observable<Message> {
    console.log('MessageService: Sending new message', messageDto);
    return this.http.post<Message>(this.apiUrl, messageDto, { headers: this.getHeaders() }).pipe(
      tap(response => console.log('MessageService: New message sent successfully', response)),
      catchError(err => {
        console.error('MessageService: Error sending new message:', err);
        return throwError(() => err);
      })
    );
  }

  replyToMessage(parentMessageId: string, contenu: string): Observable<Message> {
    const messageDto: CreateMessageDto = {
      contenu: contenu,
      parentMessageId: parentMessageId
    };
    console.log('MessageService: Replying to message', messageDto);
    return this.http.post<Message>(this.apiUrl, messageDto, { headers: this.getHeaders() }).pipe(
      tap(response => console.log('MessageService: Reply sent successfully', response)),
      catchError(err => {
        console.error('MessageService: Error replying to message:', err);
        return throwError(() => err);
      })
    );
  }

  getSentMessages(): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/sent`, { headers: this.getHeaders() }).pipe(
      tap(() => this.updateUnreadMessageCount()),
      catchError(err => {
        console.error('Error getting sent messages:', err);
        return throwError(() => err);
      })
    );
  }

  getReceivedMessages(): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/received`, { headers: this.getHeaders() }).pipe(
      tap(() => this.updateUnreadMessageCount()),
      catchError(err => {
        console.error('Error getting received messages:', err);
        return throwError(() => err);
      })
    );
  }

  getConversation(messageId: string): Observable<Message[]> {
    console.log('MessageService: Getting conversation for ID:', messageId);
    
    // Use forkJoin to make both requests in parallel
    return forkJoin({
      conversation: this.http.get<Message[]>(`${this.apiUrl}/conversation/${messageId}`, { headers: this.getHeaders() }),
      sentMessages: this.http.get<Message[]>(`${this.apiUrl}/sent`, { headers: this.getHeaders() })
    }).pipe(
      map(({ conversation, sentMessages }) => {
        console.log('MessageService: Raw conversation:', conversation);
        console.log('MessageService: Sent messages:', sentMessages);
        
        // Filter sent messages that are replies to this conversation
        const relevantSentMessages = sentMessages.filter(msg => 
          msg.parentMessage?.id === messageId
        );
        
        console.log('MessageService: Relevant sent messages:', relevantSentMessages);
        
        // Combine all messages
        const allMessages = [...conversation, ...relevantSentMessages];
        console.log('MessageService: Combined messages:', allMessages);
        
        return allMessages;
      }),
      tap(messages => console.log('MessageService: Final messages array:', messages)),
      catchError(err => {
        console.error('MessageService: Error getting conversation:', err);
        return throwError(() => err);
      })
    );
  }

  getSuperAdmin(): Observable<User> {
    return this.http.get<User>(`${this.userApiUrl}/super-admin`, { headers: this.getHeaders() });
  }
} 