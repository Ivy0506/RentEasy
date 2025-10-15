import { Injectable } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { environment } from '../../environments/environment';
import { NotificationService } from './notification.service';
import { Observable, EMPTY, Subject, timer } from 'rxjs';
import { retryWhen, tap, delayWhen } from 'rxjs/operators';

interface WebSocketMessage {
  type: string;
  data: any;
}

@Injectable({
  providedIn: 'root'
})
export class WebsocketService {
  private socket$: WebSocketSubject<any> | null = null;
  private messagesSubject = new Subject<any>();
  public messages$ = this.messagesSubject.asObservable();
  private reconnectionAttempts = 0;
  private maxReconnectAttempts = 5;
  private wsUrl: string;
  private isConnected = false;

  constructor(private notificationService: NotificationService) {
    this.wsUrl = environment.apiUrl.replace('http', 'ws');
    this.connect();
  }

  private getToken(): string | null {
    const token = localStorage.getItem('access_token');
    if (!token) {
      console.log('No token available');
      return null;
    }
    return token;
  }

  private connect() {
    if (!this.socket$ || this.socket$.closed) {
      const token = this.getToken();
      if (!token) {
        console.log('No valid token available for WebSocket connection');
        return;
      }

      // Construire l'URL sans le token
      const wsUrl = `${this.wsUrl}/notifications`;
      console.log('Attempting to connect to WebSocket...');
      
      try {
        this.socket$ = webSocket({
          url: wsUrl,
          protocol: ['authorization', token], // Utiliser le protocole pour l'authentification
          openObserver: {
            next: () => {
              console.log('WebSocket connection established successfully');
              this.isConnected = true;
              this.reconnectionAttempts = 0;
              
              // Envoyer un message d'authentification après la connexion
              this.send({
                type: 'AUTH',
                token: token
              });
            }
          },
          closeObserver: {
            next: (event) => {
              console.log('WebSocket connection closed with code:', event.code);
              this.isConnected = false;
              if (event.code !== 1000) {
                this.reconnectWebSocket();
              }
            }
          },
          deserializer: (e: MessageEvent) => {
            try {
              return JSON.parse(e.data);
            } catch (err) {
              console.error('Error parsing WebSocket message:', err);
              return null;
            }
          },
          serializer: (value: any) => {
            try {
              return JSON.stringify(value);
            } catch (err) {
              console.error('Error serializing WebSocket message:', err);
              return '';
            }
          }
        });

        this.socket$.pipe(
          retryWhen(errors =>
            errors.pipe(
              tap(err => {
                console.log('WebSocket error occurred:', err);
                this.isConnected = false;
              }),
              delayWhen(() => {
                const delay = Math.min(1000 * Math.pow(2, this.reconnectionAttempts), 30000);
                console.log(`Scheduling reconnection in ${delay}ms (attempt ${this.reconnectionAttempts + 1}/${this.maxReconnectAttempts})`);
                return timer(delay);
              })
            )
          )
        ).subscribe(
          (message) => {
            console.log('Received WebSocket message:', message);
            if (message && message.type) {
              if (message.type === 'AUTH_SUCCESS') {
                console.log('WebSocket authentication successful');
              } else {
                this.messagesSubject.next(message);
                if (message.type.startsWith('NOTIFICATION_')) {
                  this.notificationService.updateUnreadCount();
                }
              }
            }
          },
          (error) => {
            console.error('WebSocket subscription error:', error);
            this.isConnected = false;
            this.reconnectWebSocket();
          }
        );
      } catch (error) {
        console.error('Failed to create WebSocket connection:', error);
        this.isConnected = false;
      }
    }
  }

  public reconnectWebSocket() {
    if (this.reconnectionAttempts < this.maxReconnectAttempts) {
      this.reconnectionAttempts++;
      console.log(`Initiating reconnection attempt ${this.reconnectionAttempts}/${this.maxReconnectAttempts}`);
      if (this.socket$) {
        this.socket$.complete();
        this.socket$ = null;
      }
      setTimeout(() => this.connect(), 1000);
    } else {
      console.error('Maximum reconnection attempts reached. Please refresh the page or check your connection.');
    }
  }

  public close() {
    console.log('Closing WebSocket connection');
    if (this.socket$) {
      this.socket$.complete();
      this.socket$ = null;
    }
    this.isConnected = false;
    this.reconnectionAttempts = 0;
  }

  public send(message: any) {
    if (this.socket$ && !this.socket$.closed && this.isConnected) {
      console.log('Sending WebSocket message:', message);
      this.socket$.next(message);
    } else {
      console.error('Cannot send message: WebSocket is not connected');
    }
  }

  sendMessage(message: WebSocketMessage): void {
    if (this.socket$ && !this.socket$.closed && this.isConnected) {
      this.socket$.next(message);
    } else {
      console.error('WebSocket non initialisé ou fermé');
    }
  }
} 