import { Module } from '@nestjs/common';
import { FileUploadService } from './services/file-upload.service';
import { MulterModule } from '@nestjs/platform-express';

@Module({
    imports: [
        MulterModule.register({
            dest: './uploads',
        }),
    ],
    providers: [FileUploadService],
    exports: [FileUploadService],
})
export class CommonModule { } 