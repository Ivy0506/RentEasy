import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ReglementListComponent } from './reglement-list/reglement-list.component';
import { ReglementDetailComponent } from './reglement-detail/reglement-detail.component';

const routes: Routes = [
  { path: '', component: ReglementListComponent },
  { path: ':id', component: ReglementDetailComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ReglementsRoutingModule { } 