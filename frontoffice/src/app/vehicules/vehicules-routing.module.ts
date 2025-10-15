import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { VehiculeListComponent } from './vehicule-list/vehicule-list.component';
import { VehiculeDetailComponent } from './vehicule-detail/vehicule-detail.component';
import { VehiculesByCategoryComponent } from './vehicules-by-category/vehicules-by-category.component';
import { VehiculesCategoriesComponent } from './vehicules-categories/vehicules-categories.component';

const routes: Routes = [
  { path: '', component: VehiculeListComponent },
  { path: 'categories', component: VehiculesCategoriesComponent },
  { path: 'by-category', component: VehiculesByCategoryComponent },
  { path: ':id', component: VehiculeDetailComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class VehiculesRoutingModule { }
