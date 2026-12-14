import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

// Memuat variabel dari file .env lokal (jika ada) sebelum Nest membuat
// PrismaService, karena PrismaService membaca DATABASE_URL di constructor.
// Variabel yang sudah di-set di environment tidak akan ditimpa.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS: origin yang diizinkan diatur lewat CORS_ORIGINS (dipisah koma),
  // misalnya "https://we-rent.vercel.app,http://localhost:3000".
  // Jika kosong, request lintas origin dari browser tetap diblokir.
  // Methods tidak dibatasi: memakai default paket cors
  // (GET, HEAD, PUT, PATCH, POST, DELETE) termasuk preflight OPTIONS.
  const corsOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
  app.enableCors({
    origin: corsOrigins.length > 0 ? corsOrigins : false,
  });

  // Swagger UI di /docs, spesifikasi OpenAPI (JSON) di /docs-json.
  const config = new DocumentBuilder()
    .setTitle('WeRent Backend API')
    .setDescription(
      'Product catalogue and review summary API for the WeRent Product ' +
        'Detail Page. All current endpoints are public and read-only; ' +
        'no authentication is implemented yet.',
    )
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
