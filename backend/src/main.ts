import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as express from 'express';
import { ApiBody } from '@nestjs/swagger';

// Extend the Request interface to include rawBody
declare global {
  namespace Express {
    interface Request {
      rawBody: Buffer;
    }
  }
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false, // Disable the body parser to handle raw body for Stripe webhooks
  });

  // Raw body handler for Stripe webhooks
  const rawBodyBuffer = (req: any, res: any, buffer: Buffer, encoding: string) => {
    if (buffer && buffer.length) {
      req.rawBody = buffer;
    }
    return true;
  };

  // Apply body parser with raw body option for regular endpoints
  app.use(
    express.json({
      verify: rawBodyBuffer,
      limit: '10mb'
    })
  );
  app.use(
    express.urlencoded({
      verify: rawBodyBuffer,
      extended: true,
      limit: '10mb'
    })
  );

  // Enable CORS
  app.enableCors();

  // Enable validation pipes globally
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Swagger setup
  const config = new DocumentBuilder()
    .setTitle('Car Rental API')
    .setDescription('API documentation for the Car Rental application')
    .setVersion('1.0')
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management endpoints')
    .addTag('agence', 'Agency management endpoints')
    .addTag('vehicules', 'Vehicle management endpoints')
    .addTag('reservations', 'Reservation management endpoints')
    .addTag('options', 'Options management endpoints')
    .addTag('reglements', 'Payment and payment methods management endpoints')
    .addTag('promotions', 'Promotions management endpoints')
    .addTag('wishlist', 'Wishlist management endpoints')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  // Log the port number
  const port = 3000;
  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`Swagger documentation available at: http://localhost:${port}/api`);

  await app.listen(port);
}
bootstrap();