import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconDirective } from '@coreui/icons-angular';
import { InputGroupComponent, InputGroupTextDirective, FormControlDirective, ButtonDirective } from '@coreui/angular';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/authService/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    InputGroupComponent,
    InputGroupTextDirective,
    IconDirective,
    FormControlDirective,
    ButtonDirective,
    ReactiveFormsModule,
    RouterModule
  ]
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  errorMessage: string = '';
  loading: boolean = false;
  returnUrl: string = '/dashboard';
  showPassword: boolean = false;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    // Initialize form
    this.loginForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });

    // Get return URL from route parameters or default to '/dashboard'
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';

    // Don't auto-redirect on init to prevent the form from disappearing
    // We'll check authentication only when the form is submitted
    console.log('Login form initialized');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      console.warn('Login form is invalid, marking all fields as touched');
      this.loginForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.loading = true;

    const loginData = this.loginForm.value;
    console.log('Attempting login with:', { email: loginData.email });

    this.authService.login(loginData).subscribe({
      next: (response) => {
        console.log('Login successful:', response);

        // Get user role
        const userRole = this.authService.getRole();
        console.log('User role after login:', userRole);

        // Redirect based on role
        if (userRole === 'SUPER_ADMIN') {
          this.router.navigate(['/dashboard']);
        } else if (userRole === 'ADMIN_AGENCE') {
          this.router.navigate(['/admin-dashboard']);
        } else {
          // Not allowed in backoffice
          this.errorMessage = 'Accès non autorisé à ce backoffice.';
          this.authService.logout();
        }
      },
      error: (error) => {
        console.error('Login failed:', error);

        // Set appropriate error message
        if (error.status === 401) {
          this.errorMessage = 'Email ou mot de passe invalide';
        } else if (error.error && error.error.message) {
          this.errorMessage = error.error.message;
        } else {
          this.errorMessage = 'Connexion échouée. Veuillez réessayer.';
        }

        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
}
