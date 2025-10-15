import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { CardBodyComponent, CardComponent, CardGroupComponent, ColComponent, ContainerComponent, InputGroupComponent, InputGroupTextDirective, RowComponent, FormFeedbackComponent, FormControlDirective, ButtonDirective } from '@coreui/angular';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from '../../../services/authService/auth.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    CardBodyComponent,
    CardComponent,
    CardGroupComponent,
    ColComponent,
    ContainerComponent,
    InputGroupComponent,
    InputGroupTextDirective,
    RowComponent,
    FormFeedbackComponent,
    FormControlDirective,
    ButtonDirective
  ]
})
export class ForgotPasswordComponent {
  forgotPasswordForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email])
  });

  loading = false;
  successMessage: string | null = null;
  errorMessage: string | null = null;

  constructor(private authService: AuthService) {}

  onSubmit() {
    console.log('onSubmit called');
    this.loading = true;
    this.successMessage = null;
    this.errorMessage = null;

    this.authService.requestAdminAgencePasswordReset(this.forgotPasswordForm.value.email!).subscribe({
      next: () => {
        // Backend should return a generic success message for security
        this.successMessage = 'If your email is in our system, a password reset link has been sent.';
        this.loading = false;
      },
      error: (error) => {
        // Handle specific errors if needed, but a generic message is safer
        this.errorMessage = 'An error occurred. Please try again.';
        this.loading = false;
        console.error('Password reset request error:', error);
      }
    });
  }

  onButtonClick() {
    console.log('Button clicked!');
    console.log('Form validity:', this.forgotPasswordForm.valid);
    if (this.forgotPasswordForm.valid) {
      console.log('Form is valid, calling onSubmit()');
      this.onSubmit(); // Explicitly call onSubmit if form is valid
    } else {
      console.log('Form is invalid, not calling onSubmit()');
      // Optionally, mark fields as touched to display validation errors
      this.forgotPasswordForm.markAllAsTouched();
    }
  }
} 