import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { WishlistListComponent } from './wishlist-list/wishlist-list.component';

const routes: Routes = [
  { path: '', component: WishlistListComponent }
];

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    WishlistListComponent
  ]
})
export class WishlistModule { } 