import 'reflect-metadata';
import 'dotenv/config';
import { Logger, Module, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ApiGraphqlModule } from '../../../../libs/backend/graphql/src';
import { ApiRestModule } from '../../../../libs/backend/rest/src';

@Module({ imports: [ApiGraphqlModule, ApiRestModule] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
  const config = new DocumentBuilder().setTitle('Dev Workspace API').setVersion('1.0').addBearerAuth().build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
  await app.listen(Number(process.env.API_PORT ?? process.env.PORT ?? 3300), '127.0.0.1');
  new Logger('Bootstrap').log('API disponible sur ' + await app.getUrl());
}

bootstrap().catch((error: unknown) => {
  new Logger('Bootstrap').error(error);
  process.exitCode = 1;
});
