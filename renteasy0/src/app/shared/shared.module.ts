import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DefaultProfileImageComponent } from './components/default-profile-image/default-profile-image.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    DefaultProfileImageComponent
  ],
  exports: [
    DefaultProfileImageComponent
  ]
})
export class SharedModule { } 