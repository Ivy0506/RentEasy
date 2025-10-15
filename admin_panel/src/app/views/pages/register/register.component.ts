import { Component, OnInit } from '@angular/core';
import { IconModule } from '@coreui/icons-angular';
import {
  CardComponent,
  CardBodyComponent,
  InputGroupComponent,
  InputGroupTextDirective,
  ButtonDirective,
  FormDirective,
  FormControlDirective
} from '@coreui/angular';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/authService/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  imports: [
    CommonModule,
    CardComponent,
    CardBodyComponent,
    InputGroupComponent,
    InputGroupTextDirective,
    IconModule,
    ButtonDirective,
    FormDirective,
    FormControlDirective,
    ReactiveFormsModule,
    RouterModule
  ],
  standalone: true
})
export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  errorMessage: string = '';
  loading: boolean = false;
  successMessage: string = '';

  // L'inscription est toujours pour une agence
  isAgenceSignup: boolean = true;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // Initialize form
    this.registerForm = this.formBuilder.group({
      // Required fields for agency
      prenom: ['', [Validators.required, Validators.minLength(2)]],
      nom: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      telephone: ['', [Validators.required, Validators.pattern(/^\+?[0-9]{8,15}$/)]],
      adresse: ['', Validators.required],
      codePostal: ['', [Validators.required, Validators.pattern(/^[0-9]{4,5}$/)]],
      // Définir le rôle comme 'agence' par défaut et non modifiable
      role: ['client', Validators.required],
      motDePasse: ['', [Validators.required, Validators.minLength(6)]],
      motDePasseConfirmation: ['', Validators.required],

      // Optional fields
      ville: [''],
      pays: [''],

      // Agency specific fields (required)
      matriculeFiscal: ['', Validators.required],
      horairesOuverture: ['', Validators.required],
      horairesFermeture: ['', Validators.required],
      image: ['']
    }, {
      validators: this.passwordMatchValidator
    });

    // If user is already logged in, redirect to dashboard
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  // Custom validator to check if password and confirmation match
  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('motDePasse');
    const confirmPassword = control.get('motDePasseConfirmation');

    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    return null;
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.loading = true;

    // Convert the code postal to number
    const formValues = this.registerForm.value;
    const codePostal = parseInt(formValues.codePostal, 10);

    // Create registration data object
    const registerData = {
      ...formValues,
      codePostal: codePostal,
      // Make sure to set role to "client" when registering an agency
      role: "client",
      // Map to backend expected field names
      password: formValues.motDePasse // Keep the password field for frontend model
    };

    delete registerData.motDePasseConfirmation; // Remove confirmation field

    console.log('Attempting registration with:', {
      email: registerData.email,
      role: registerData.role
    });

    this.authService.register(registerData).subscribe({
      next: (response) => {
        console.log('Registration successful:', response);
        this.successMessage = 'Agence enregistrée avec succès! Redirection vers le tableau de bord...';

        // Redirect after a short delay to show the success message
        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 1500);
      },
      error: (error) => {
        console.error('Registration failed:', error);

        // Set appropriate error message
        if (error.error && error.error.message) {
          if (Array.isArray(error.error.message)) {
            this.errorMessage = error.error.message.join(', ');
          } else {
            this.errorMessage = error.error.message;
          }
        } else if (error.status === 409) {
          this.errorMessage = 'Cet email est déjà inscrit.';
        } else {
          this.errorMessage = 'L\'inscription a échoué. Veuillez réessayer.';
        }

        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      }
    });
  }
}
