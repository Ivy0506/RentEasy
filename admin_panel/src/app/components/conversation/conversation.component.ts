import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router'; // Import Router
import { MessageService } from '../../services/message.service';
import { Message } from '../../models/message.model';
import { CreateMessageDto } from '../../models/create-message.model';
import { AuthService } from '../../services/authService/auth.service';
import { CommonModule, DatePipe } from '@angular/common'; // Import CommonModule and DatePipe
import { FormsModule } from '@angular/forms'; // Import FormsModule for ngModel
import { RouterModule } from '@angular/router'; // Import RouterModule

@Component({
  selector: 'app-conversation',
  templateUrl: './conversation.component.html',
  styleUrls: ['./conversation.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, RouterModule] // Add FormsModule and DatePipe to imports
})
export class ConversationComponent implements OnInit {
  conversation: Message[] = [];
  newMessage = '';
  currentUserId: string | null = null; // Initialize as null
  currentUserRole: string | null = null; // Add currentUserRole property

  constructor(
    private route: ActivatedRoute,
    private messageService: MessageService,
    private authService: AuthService,
    private router: Router // Inject Router
  ) {}

  ngOnInit() {
    this.currentUserId = this.authService.getUserId(); // Use getUserId to get the current user's ID
    this.currentUserRole = this.authService.getRole(); // Get current user role
    const messageId = this.route.snapshot.paramMap.get('messageId');
    if (messageId) {
      this.loadConversation(messageId);
    } else {
      // Handle case where messageId is missing, e.g., redirect to message list
      this.router.navigate(['/messages']); // Redirect to messages list
    }
  }

  loadConversation(messageId: string) {
    this.messageService.getConversation(messageId)
      .subscribe(conversation => {
        this.conversation = conversation;
        if (this.conversation.length === 0) {
          this.errorMessage = 'Conversation not found or empty.';
        }
      }, error => {
        console.error('Error loading conversation:', error);
        this.errorMessage = 'Failed to load conversation.';
      });
  }

  sendReply() {
    if (!this.newMessage.trim()) {
      this.errorMessage = 'Message cannot be empty.';
      return;
    }

    if (!this.conversation || this.conversation.length === 0) {
      this.errorMessage = 'Cannot send reply: no active conversation.';
      return;
    }

    const reply: CreateMessageDto = {
      contenu: this.newMessage,
      parentMessageId: this.conversation[0].id // Reply to the root message
    };

    this.messageService.sendMessage(reply)
      .subscribe(() => {
        this.newMessage = '';
        this.loadConversation(this.conversation[0].id); // Reload conversation to show new message
      }, error => {
        console.error('Error sending reply:', error);
        this.errorMessage = 'Failed to send reply.';
      });
  }

  errorMessage: string | null = null; // Add errorMessage property
} 