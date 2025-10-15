import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ReglementListComponent } from './reglement-list/reglement-list.component';
import { ReglementDetailComponent } from './reglement-detail/reglement-detail.component';
import { ReglementsRoutingModule } from './reglements-routing.module';

@NgModule({
  declarations: [
    ReglementListComponent,
    ReglementDetailComponent
  ],
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    ReglementsRoutingModule
  ],
  exports: [
    ReglementListComponent,
    ReglementDetailComponent
  ]
})
export class ReglementsModule { } 