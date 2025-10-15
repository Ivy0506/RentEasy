import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { provideRouter, Routes } from '@angular/router';
// Temporary comment to trigger linter re-evaluation
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { importProvidersFrom } from '@angular/core';
// import { AppRoutingModule } from './app/app-routing.module';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './app/interceptors/auth.interceptor';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { SharedModule } from './app/shared/shared.module';

// Import components used in routes
import { LoginComponent } from './app/auth/login/login.component';
import { RegisterComponent } from './app/auth/register/register.component';
import { HomeComponent } from './app/home/home.component';
import { ProfileComponent } from './app/auth/profile/profile.component';
import { MesAvisComponent } from './app/auth/mes-avis/mes-avis.component';
import { ForgotPasswordComponent } from './app/auth/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './app/auth/reset-password/reset-password.component';
import { PasswordResetTesterComponent } from './app/auth/auth.service.test-helper';
import { AuthLoginTestComponent } from './app/auth/auth-login-test.component';
import { AuthGuardService } from './app/auth/auth-guard.service';
import { ConfirmEmailComponent, ConfirmEmailCodeComponent } from './app/auth/confirm-email/confirm-email.component';
import { ReservationConditionsComponent } from './app/conditions/reservation/reservation-conditions.component';
import { FaqComponent } from './app/conditions/faq/faq.component';
import { ApiTestComponent } from './app/api-test/api-test.component';
import { MessageListComponent } from './app/messages/message-list/message-list.component';
import { ConversationComponent } from './app/messages/conversation/conversation.component';

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'test-reset-password', component: PasswordResetTesterComponent },
  { path: 'test-login', component: AuthLoginTestComponent },
  { path: 'vehicules', loadChildren: () => import('./app/vehicules/vehicules.module').then(m => m.VehiculesModule) },
  { path: 'categorie', loadChildren: () => import('./app/categorie/categorie.module').then(m => m.CategorieModule) },
  { path: 'reservations', loadChildren: () => import('./app/reservations/reservations.module').then(m => m.ReservationsModule) },
  { path: 'wishlist', loadChildren: () => import('./app/wishlist/wishlist.module').then(m => m.WishlistModule) },
  { path: 'promotions', loadChildren: () => import('./app/promotions/promotions.module').then(m => m.PromotionsModule) },
  { path: 'options', loadChildren: () => import('./app/options/options.module').then(m => m.OptionsModule) },
  { path: 'agences', loadChildren: () => import('./app/agences/agences.module').then(m => m.AgencesModule) },
  { path: 'payment', loadChildren: () => import('./app/payment/payment.module').then(m => m.PaymentModule) },
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuardService] },
  { path: 'mes-avis', component: MesAvisComponent, canActivate: [AuthGuardService] },
  { path: 'confirm-email/:token', component: ConfirmEmailComponent },
  { path: 'confirm-email-code', component: ConfirmEmailCodeComponent },
  { path: 'conditions-reservation', component: ReservationConditionsComponent },
  { path: 'faq', component: FaqComponent },
  { path: 'api-test', component: ApiTestComponent },
  { path: 'messages', component: MessageListComponent, canActivate: [AuthGuardService] },
  { path: 'conversation/:id', component: ConversationComponent, canActivate: [AuthGuardService] },
  { path: 'reservation/success', redirectTo: 'payment/success', pathMatch: 'full' }
];

bootstrapApplication(AppComponent, {
  providers: [
    importProvidersFrom(
      BrowserModule,
      FormsModule,
      ReactiveFormsModule,
      SharedModule
    ),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    AuthGuardService
  ]
});
