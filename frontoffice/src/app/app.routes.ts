import { Routes } from '@angular/router';
import { PaymentSuccessComponent } from './payment/payment-success/payment-success.component';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'auth',
    loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule)
  },
  {
    path: 'vehicules',
    loadChildren: () => import('./vehicules/vehicules.module').then(m => m.VehiculesModule)
  },
  {
    path: 'reservations',
    loadChildren: () => import('./reservations/reservations.module').then(m => m.ReservationsModule)
  },
  {
    path: 'messages',
    loadComponent: () => import('./messages/message-list/message-list.component').then(m => m.MessageListComponent)
  },
  {
    path: 'messages/:id',
    loadComponent: () => import('./messages/conversation/conversation.component').then(m => m.ConversationComponent)
  },
  {
    path: 'reglements',
    loadChildren: () => import('./reglements/reglements.module').then(m => m.ReglementsModule)
  },
  {
    path: 'payment/success',
    component: PaymentSuccessComponent
  },
  {
    path: 'reservation/success',
    component: PaymentSuccessComponent
  },
  {
    path: 'payment',
    children: [
      {
        path: 'checkout/:reservationId',
        loadComponent: () => import('./payment/payment-checkout/payment-checkout.component').then(m => m.PaymentCheckoutComponent)
      },
      {
        path: 'test/:reservationId',
        loadComponent: () => import('./payment/payment-test/payment-test.component').then(m => m.PaymentTestComponent)
      }
    ]
  }
]; 