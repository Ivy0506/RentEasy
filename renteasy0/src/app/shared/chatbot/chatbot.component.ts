import { Component, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="chatbot-fab" (click)="toggleChat()">
      <i class="bi bi-chat-dots"></i>
    </div>
    <div class="chatbot-window" *ngIf="open">
      <div class="chatbot-header">
        <span>Chatbot</span>
        <button class="close-btn" (click)="toggleChat()">&times;</button>
      </div>
      <div class="chatbot-messages" #messagesContainer>
        <div *ngFor="let msg of messages" [ngClass]="{'user': msg.from === 'user', 'bot': msg.from === 'bot'}" class="chatbot-msg-row">
          <span class="avatar" *ngIf="msg.from === 'bot'">
            <i class="bi bi-robot"></i>
          </span>
          <span class="avatar user-avatar" *ngIf="msg.from === 'user'">
            <i class="bi bi-person-circle"></i>
          </span>
          <span class="msg-text">{{ msg.text }}</span>
        </div>
        <div *ngIf="loading" class="bot chatbot-msg-row">
          <span class="avatar"><i class="bi bi-robot"></i></span>
          <span class="msg-text">...</span>
        </div>
      </div>
      <form (ngSubmit)="sendMessage()" class="chatbot-form">
        <input [(ngModel)]="question" name="question" class="form-control" [placeholder]="loading ? 'Veuillez patienter...' : 'Posez votre question...'" [disabled]="loading" required />
        <button class="btn btn-primary" type="submit" [disabled]="loading || !question.trim()">Envoyer</button>
      </form>
    </div>
  `,
  styles: [`
    .chatbot-fab {
      position: fixed;
      bottom: 30px;
      right: 110px;
      width: 60px;
      height: 60px;
      background: #3b82f6;
      color: #fff;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2rem;
      box-shadow: 0 4px 16px rgba(59,130,246,0.2);
      cursor: pointer;
      z-index: 1100;
      transition: background 0.2s;
    }
    .chatbot-fab:hover {
      background: #2563eb;
    }
    .chatbot-window {
      position: fixed;
      bottom: 100px;
      right: 40px;
      width: 350px;
      max-width: 95vw;
      background: #fff;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.18);
      z-index: 1200;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: chatbot-pop 0.2s;
    }
    @keyframes chatbot-pop {
      from { transform: scale(0.8); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    .chatbot-header {
      background: #3b82f6;
      color: #fff;
      padding: 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: bold;
    }
    .close-btn {
      background: none;
      border: none;
      color: #fff;
      font-size: 1.5rem;
      cursor: pointer;
    }
    .chatbot-messages {
      padding: 1rem;
      flex: 1;
      overflow-y: auto;
      background: #f8fafc;
      max-height: 300px;
    }
    .chatbot-messages .user {
      text-align: right;
      margin-bottom: 0.5rem;
    }
    .chatbot-messages .bot {
      text-align: left;
      color: #2563eb;
      margin-bottom: 0.5rem;
    }
    .chatbot-form {
      display: flex;
      gap: 0.5rem;
      padding: 1rem;
      border-top: 1px solid #eee;
      background: #fff;
    }
    .chatbot-form input {
      flex: 1;
    }
    .chatbot-msg-row {
      display: flex;
      align-items: flex-end;
      margin-bottom: 0.5rem;
    }
    .avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #e0e7ef;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 8px;
      font-size: 1.3rem;
    }
    .user-avatar {
      background: #3b82f6;
      color: #fff;
      margin-left: auto;
      margin-right: 0;
    }
    .msg-text {
      background: #f1f5f9;
      border-radius: 8px;
      padding: 8px 14px;
      max-width: 70%;
      word-break: break-word;
      font-size: 1rem;
    }
    .user .msg-text {
      background: #3b82f6;
      color: #fff;
      margin-left: auto;
    }
    .bot .msg-text {
      background: #f1f5f9;
      color: #2563eb;
    }
  `]
})
export class ChatbotComponent implements AfterViewChecked {
  open = false;
  question = '';
  loading = false;
  messages: { from: 'user' | 'bot', text: string }[] = [];
  @ViewChild('messagesContainer') private messagesContainer?: ElementRef;

  constructor(private http: HttpClient) {}

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  toggleChat() {
    this.open = !this.open;
    setTimeout(() => this.scrollToBottom(), 100);
  }

  sendMessage() {
    if (!this.question.trim()) return;
    const q = this.question;
    this.messages.push({ from: 'user', text: q });
    this.question = '';
    this.loading = true;
    
    this.http.post<any>('http://localhost:3000/api/chatbot/ask', 
      { question: q },
      {
        headers: new HttpHeaders({
          'Content-Type': 'application/json',
          'accept': '*/*'
        })
      }
    ).subscribe({
      next: (res) => {
        const response = res.response || 'Réponse non disponible.';
        this.messages.push({ from: 'bot', text: response });
        this.loading = false;
        this.scrollToBottom();
      },
      error: (err) => {
        console.error('Erreur chatbot détaillée:', err);
        
        let errorMsg = "Une erreur est survenue. Peut-être que le service de chatbot n'est pas disponible?";
        
        if (err.error && typeof err.error === 'object') {
          errorMsg = err.error.message || err.error.error || errorMsg;
        } else if (typeof err.error === 'string') {
          errorMsg = err.error;
        }
        
        this.messages.push({ from: 'bot', text: errorMsg });
        this.loading = false;
        this.scrollToBottom();
      }
    });
  }

  scrollToBottom() {
    if (this.messagesContainer) {
      try {
        this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
      } catch (err) {}
    }
  }
} 