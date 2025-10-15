import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { PaymentSuccessComponent } from './payment-success/payment-success.component';
import { PaymentCheckoutComponent } from './payment-checkout/payment-checkout.component';
import { PaymentTestComponent } from './payment-test/payment-test.component';

const routes: Routes = [
  {
    path: 'checkout/:reservationId',
    component: PaymentCheckoutComponent
  },
  {
    path: 'success',
    component: PaymentSuccessComponent
  },
  {
    path: 'test/:reservationId',
    component: PaymentTestComponent
  }
];

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    RouterModule.forChild(routes)
  ]
})
export class PaymentModule { } 