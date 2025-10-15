import { Controller, Get, Post, Body } from '@nestjs/common';
import { AppService } from './app.service';
// import { AuthService } from './auth.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // La route de confirmation doit être déplacée dans le contrôleur d'authentification
}