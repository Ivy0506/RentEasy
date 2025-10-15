import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from './entities/user.entity';
import { Reservation } from 'src/reservation/entities/reservation.entity';
import { Agence } from 'src/agence/entities/agence.entity';
import { FileUploadService } from '../common/services/file-upload.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Reservation, Agence])
  ],
  providers: [UsersService, FileUploadService],
  controllers: [UsersController],
  exports: [UsersService] // Pour être utilisé dans AuthService
})
export class UsersModule {}
