import { Module } from '@nestjs/common';
import { RolesGuard } from './roles.guard';
import { SuperAdminGuard } from './super-admin.guard';

@Module({
  providers: [RolesGuard, SuperAdminGuard],
  exports: [RolesGuard, SuperAdminGuard],
})
export class RolesModule {}
