import { Component, OnInit, OnDestroy, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule, ParamMap } from '@angular/router';
import { MessageService } from '../../services/message.service';
import { Message, CreateMessageDto } from '../../models/message.model';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/user.model';
import { FormsModule } from '@angular/forms';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-conversation',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './conversation.component.html',
  styleUrls: ['./conversation.component.css']
})
export class ConversationComponent implements OnInit, OnDestroy {
  conversation: Message[] = [];
  messageId: string | null = null;
  newMessageContent: string = '';
  currentUser: User | null = null;
  loading = false;
  error: string | null = null;
  private refreshSubscription: Subscription | undefined;
  @ViewChild('messagesContainer') private messagesContainer?: ElementRef;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private messageService: MessageService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    // Get current user first
    this.currentUser = this.authService.currentUser;
    if (!this.currentUser) {
      console.error('No current user found');
      this.error = 'User not authenticated';
      return;
    }

    // Then subscribe to route params
    this.route.paramMap.subscribe((params: ParamMap) => {
      console.log('Route parameters:', params);
      this.messageId = params.get('id');
      if (this.messageId) {
        console.log('Conversation ID from route:', this.messageId);
        this.loadConversation();
        this.startAutoRefresh();
      } else {
        console.warn('No messageId found in route parameters.');
        this.error = 'No conversation selected.';
      }
    });
  }

  ngOnDestroy(): void {
    this.stopAutoRefresh();
  }

  loadConversation(): void {
    if (!this.messageId) return;
    this.loading = true;
    this.error = null;
    console.log('Attempting to load conversation for ID:', this.messageId);
    this.messageService.getConversation(this.messageId).subscribe({
      next: (data) => {
        console.log('Conversation data received:', data);
        if (Array.isArray(data)) {
          const sortedMessages = [...data].sort((a, b) => {
            const dateA = new Date(a.dateEnvoi).getTime();
            const dateB = new Date(b.dateEnvoi).getTime();
            if (isNaN(dateA) || isNaN(dateB)) {
              console.warn('Invalid date encountered:', { a: a.dateEnvoi, b: b.dateEnvoi });
              return 0;
            }
            return dateA - dateB;
          });
          
          this.conversation = sortedMessages;
          console.log('Sorted conversation:', this.conversation);
          this.cdr.detectChanges();
        } else {
          console.error('Received non-array data for conversation:', data);
          this.error = 'Invalid conversation data received';
        }
        this.loading = false;
        setTimeout(() => {
          this.scrollToBottom();
          this.cdr.detectChanges();
        }, 100);
      },
      error: (err) => {
        console.error('Error loading conversation:', err);
        this.error = 'Failed to load conversation.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  sendMessage(): void {
    console.log('Current newMessageContent:', this.newMessageContent);
    console.log('Current messageId:', this.messageId);
    if (!this.newMessageContent.trim() || !this.messageId) {
      console.warn('Attempted to send empty message or missing messageId.');
      return;
    }

    const contentToSend = this.newMessageContent;
    this.newMessageContent = ''; // Clear input immediately
    this.error = null;
    this.cdr.detectChanges();

    console.log('Attempting to send reply to message ID:', this.messageId, 'with content:', contentToSend);
    this.messageService.replyToMessage(this.messageId, contentToSend).subscribe({
      next: (savedMessage) => {
        console.log('Message sent successfully:', savedMessage);
        setTimeout(() => {
          this.loadConversation();
        }, 500);
      },
      error: (err) => {
        console.error('Error sending message:', err);
        this.error = err.error?.message || 'Failed to send message.';
        this.newMessageContent = contentToSend; // Restore content if send failed
        this.cdr.detectChanges();
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/messages']);
  }

  isSentByCurrentUser(message: Message): boolean {
    if (!this.currentUser || !message.expediteur) {
      return false;
    }
    return this.currentUser.id === message.expediteur.id;
  }

  getSenderName(message: Message): string {
    if (this.isSentByCurrentUser(message)) {
      return 'Moi';
    }
    if (!message.expediteur) {
      return 'Utilisateur inconnu';
    }
    return `${message.expediteur.nom || ''} ${message.expediteur.prenom || ''}`.trim() || 'Utilisateur inconnu';
  }

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
      }
    } catch (err) {
      console.error('Could not scroll to bottom:', err);
    }
  }

  private startAutoRefresh(): void {
    // Refresh conversation every 10 seconds
    this.refreshSubscription = interval(10000).subscribe(() => {
      this.loadConversation();
    });
  }

  private stopAutoRefresh(): void {
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
  }

  trackByMessageId(index: number, message: Message): string {
    return message.id;
  }
} 