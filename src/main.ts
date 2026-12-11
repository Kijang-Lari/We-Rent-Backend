import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// Memuat variabel dari file .env lokal (jika ada) sebelum Nest membuat
// PrismaService, karena PrismaService membaca DATABASE_URL di constructor.
// Variabel yang sudah di-set di environment tidak akan ditimpa.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
