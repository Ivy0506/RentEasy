import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CardBodyComponent, CardComponent, CardGroupComponent, ColComponent, ContainerComponent, InputGroupComponent, InputGroupTextDirective, RowComponent, FormFeedbackComponent, FormControlDirective, ButtonDirective } from '@coreui/angular';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from '../../../services/authService/auth.service';
import { matchPasswordsValidator } from '../../../validators/match-passwords.validator';
import { catchError, of } from 'rxjs';
import { IconSetService } from '@coreui/icons-angular';
import { freeSet } from '@coreui/icons';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss'],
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
    IconDirective,
    InputGroupComponent,
    InputGroupTextDirective,
    RowComponent,
    FormFeedbackComponent,
    FormControlDirective,
    ButtonDirective
  ]
})
export class ResetPasswordComponent implements OnInit {
  resetPasswordForm = new FormGroup({
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
    confirmPassword: new FormControl('', Validators.required)
  }, { validators: matchPasswordsValidator });

  token: string | null = null;
  loading = false;
  successMessage: string | null = null;
  errorMessage: string | null = null;
  tokenInvalid = false;
  passwordVisible = false;

  constructor(private route: ActivatedRoute, private authService: AuthService, private router: Router, private iconSetService: IconSetService) {
    console.log('ResetPasswordComponent: Constructor called.');
    this.iconSetService.icons = freeSet;
  }

  ngOnInit(): void {
    console.log('ResetPasswordComponent: ngOnInit called.');
    this.route.queryParams.subscribe(params => {
      this.token = params['token'];
      if (!this.token) {
        this.tokenInvalid = true;
        this.errorMessage = 'Invalid or missing reset token.';
      }
    });
  }

  onSubmit() {
    console.log('ResetPasswordComponent: onSubmit called');
    console.log('ResetPasswordComponent: Form validity:', this.resetPasswordForm.valid);
    if (this.resetPasswordForm.invalid) {
      console.log('ResetPasswordComponent: Form errors:', this.resetPasswordForm.errors);
      Object.keys(this.resetPasswordForm.controls).forEach(key => {
        const controlErrors = this.resetPasswordForm.get(key)?.errors;
        if (controlErrors) {
          console.log(`Control ${key} errors:`, controlErrors);
        }
      });
    }
    console.log('ResetPasswordComponent: Token invalid state:', this.tokenInvalid);

    if (this.resetPasswordForm.valid && !this.tokenInvalid) {
      this.loading = true;
      this.successMessage = null;
      this.errorMessage = null;

      const newPassword = this.resetPasswordForm.value.password!;
      console.log('ResetPasswordComponent: Attempting to reset password for token:', this.token);
      console.log('ResetPasswordComponent: New password length:', newPassword.length);

      this.authService.resetAdminAgencePassword(this.token!, newPassword).pipe(
        catchError(error => {
          console.error('ResetPasswordComponent: Password reset error:', error);
          this.errorMessage = 'An error occurred during password reset. The link may be invalid or expired.';
          this.tokenInvalid = true;
          this.loading = false;
          return of(null);
        })
      )
      .subscribe(response => {
        console.log('ResetPasswordComponent: Password reset response received:', response);
        if (response) {
          this.successMessage = 'Your password has been reset successfully. Redirecting to login...';
          this.loading = false;
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 3000);
        } else {
          console.log('ResetPasswordComponent: No response received from backend, possibly due to error caught earlier.');
        }
      });
    } else if (this.resetPasswordForm.invalid) {
       this.errorMessage = 'Please ensure passwords match and meet the minimum length.';
       console.warn('ResetPasswordComponent: Form is invalid. Error messages should be displayed.');
    }
  }

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  // Custom validator function (to be implemented)
  // matchPasswordsValidator(form: FormGroup) {
  //   const password = form.get('password');
  //   const confirmPassword = form.get('confirmPassword');
  //   return password && confirmPassword && password.value === confirmPassword.value ? null : { mismatch: true };
  // }

} 