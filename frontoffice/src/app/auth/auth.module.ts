import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { ConfirmEmailComponent } from './confirm-email/confirm-email.component';
import { ProfileComponent } from './profile/profile.component';
import { MesAvisComponent } from './mes-avis/mes-avis.component';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'confirm-email', component: ConfirmEmailComponent },
  { path: 'profile', component: ProfileComponent },
  { path: 'mes-avis', component: MesAvisComponent },
  // Default redirect for /auth if no specific path is matched
  { path: '', redirectTo: 'login', pathMatch: 'full' }
];

@NgModule({
  declarations: [
    // Declare components that belong to this module
    // LoginComponent,
    // RegisterComponent,
    // ForgotPasswordComponent,
    // ResetPasswordComponent,
    // ConfirmEmailComponent,
    // ProfileComponent,
    // MesAvisComponent
    // Components should be imported directly if standalone
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes),
    LoginComponent, // Import standalone components
    RegisterComponent,
    ForgotPasswordComponent,
    ResetPasswordComponent,
    ConfirmEmailComponent,
    ProfileComponent,
    MesAvisComponent
  ]
})
export class AuthModule { } 