import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CategorieRoutingModule } from './categorie-routing.module';
import { CategorieListComponent } from './categorie-list/categorie-list.component';

@NgModule({
  imports: [
    CommonModule,
    CategorieRoutingModule,
    CategorieListComponent
  ]
})
export class CategorieModule { }
