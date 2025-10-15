import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { Message } from './entities/message.entity';
import { User } from 'src/users/entities/user.entity';
import { Agence } from 'src/agence/entities/agence.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Message, User, Agence])],
  controllers: [MessagesController],
  providers: [MessagesService],
  exports: [MessagesService],
})
export class MessagesModule {} 