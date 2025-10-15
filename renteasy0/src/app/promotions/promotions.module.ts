import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { PromotionListComponent } from './promotion-list/promotion-list.component';
import { PromotionDetailComponent } from './promotion-detail/promotion-detail.component';

const routes: Routes = [
  { path: '', component: PromotionListComponent },
  { path: ':id', component: PromotionDetailComponent }
];

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    PromotionListComponent,
    PromotionDetailComponent
  ]
})
export class PromotionsModule { } 