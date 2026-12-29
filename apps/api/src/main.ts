import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadConfig } from './config.js';

const config = loadConfig(process.env);
const app = await NestFactory.create(AppModule.with(config));
app.enableShutdownHooks();
// Not awaited: Vercel takes over `listen` and only answers once this file has loaded.
void app.listen(config.PORT);
