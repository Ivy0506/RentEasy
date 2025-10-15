import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { FavorisListComponent } from './favoris-list/favoris-list.component';

const routes: Routes = [
  { path: '', component: FavorisListComponent }
];

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    FavorisListComponent
  ]
})
export class FavorisModule { } 