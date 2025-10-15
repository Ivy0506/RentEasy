import { Injectable } from '@nestjs/common';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class FileUploadService {
    getMulterOptions(destination: string) {
        return {
            storage: diskStorage({
                destination: (req, file, cb) => {
                    const uploadPath = `./uploads/${destination}`;
                    // Create directory if it doesn't exist
                    if (!existsSync(uploadPath)) {
                        mkdirSync(uploadPath, { recursive: true });
                    }
                    cb(null, uploadPath);
                },
                filename: (req, file, cb) => {
                    // Generate a unique name for the file
                    const uniqueSuffix = uuidv4();
                    const fileExtension = extname(file.originalname);
                    cb(null, `${uniqueSuffix}${fileExtension}`);
                },
            }),
            fileFilter: (req, file, cb) => {
                // Accept only image files
                if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
                    return cb(new Error('Only image files are allowed!'), false);
                }
                cb(null, true);
            },
            limits: {
                fileSize: 5 * 1024 * 1024, // 5MB
            },
        };
    }

    // Generate the URL for accessing the file
    getFileUrl(destination: string, filename: string): string {
        return `/uploads/${destination}/${filename}`;
    }
} 