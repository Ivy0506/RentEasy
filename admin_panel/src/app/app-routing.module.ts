import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { routes as appRoutes } from './app.routes';
import { UnauthorizedComponent } from './unauthorized/unauthorized.component';

const routes: Routes = [
  ...appRoutes,
  { path: 'unauthorized', component: UnauthorizedComponent },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { } 