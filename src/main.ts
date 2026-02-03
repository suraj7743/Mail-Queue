import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import hbs from 'hbs';
import { join } from 'path';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as express from 'express';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = new DocumentBuilder()
    .setTitle('SMS SERVICE ')
    .setDescription('Internal Sms Service ')
    .setVersion('1.0')
    .addTag('sms')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strips unknown fields
      forbidNonWhitelisted: true, // rejects unknown fields
      transform: true, // applies class-transformer
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.use('/public', express.static(join(__dirname, '..', 'public')));

  app.setBaseViewsDir(join(__dirname, '..', 'views'));
  app.setViewEngine('hbs');

  // register partials (shared snippets) and helpers
  hbs.registerPartials(join(__dirname, '..', 'views', 'partials'));
  hbs.registerHelper('default', (v: any, d: any) =>
    v == null || v === '' ? d : v,
  );

  const port = app.get(ConfigService).get<number>('PORT') ?? 3000;
  app.setGlobalPrefix('api');
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`http://localhost:${port}/api`);
}
bootstrap();
