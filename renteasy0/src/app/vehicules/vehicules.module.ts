import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VehiculesRoutingModule } from './vehicules-routing.module';
import { VehiculeListComponent } from './vehicule-list/vehicule-list.component';
import { VehiculeDetailComponent } from './vehicule-detail/vehicule-detail.component';
import { VehiculesByCategoryComponent } from './vehicules-by-category/vehicules-by-category.component';
import { VehiculesCategoriesComponent } from './vehicules-categories/vehicules-categories.component';

@NgModule({
  imports: [
    CommonModule,
    VehiculesRoutingModule,
    VehiculeListComponent,
    VehiculeDetailComponent,
    VehiculesByCategoryComponent,
    VehiculesCategoriesComponent
  ]
})
export class VehiculesModule { }
