import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { OptionListComponent } from './option-list/option-list.component';
import { OptionDetailComponent } from './option-detail/option-detail.component';
import { OptionsByAgenceComponent } from './options-by-agence/options-by-agence.component';

const routes: Routes = [
  { path: '', component: OptionListComponent },
  { path: 'agence/:id', component: OptionsByAgenceComponent },
  { path: ':id', component: OptionDetailComponent }
];

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    OptionListComponent,
    OptionDetailComponent,
    OptionsByAgenceComponent
  ]
})
export class OptionsModule { } 