import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { AgenceListComponent } from './agence-list/agence-list.component';
import { AgenceDetailComponent } from './agence-detail/agence-detail.component';

const routes: Routes = [
  { path: '', component: AgenceListComponent },
  { path: ':id', component: AgenceDetailComponent }
];

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    AgenceListComponent,
    AgenceDetailComponent
  ]
})
export class AgencesModule { } 