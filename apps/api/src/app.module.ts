import {
  Module,
  type DynamicModule,
  type MiddlewareConsumer,
  type NestModule,
} from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ChatModel } from './agent/chat-model.js';
import { ModelBudget } from './agent/model-budget.js';
import { OpenAiCompatibleModel } from './agent/openai-compatible.model.js';
import { ScriptedModel } from './agent/scripted.model.js';
import type { Config } from './config.js';
import { ConversationController } from './conversation/conversation.controller.js';
import { ConversationRepository } from './conversation/conversation.repository.js';
import { ConversationService } from './conversation/conversation.service.js';
import { StepRunner } from './conversation/step-runner.js';
import { VisitorLimit } from './conversation/visitor-limit.js';
import { Database } from './database/database.js';
import { ApiErrorFilter } from './http/api-error.filter.js';
import { continueTrace } from './tracing/continue-trace.js';
import { LangfuseTracer } from './tracing/langfuse.tracer.js';
import { NoTracer, TurnTracer } from './tracing/turn-tracer.js';

@Module({})
export class AppModule implements NestModule {
  static with(config: Config): DynamicModule {
    return {
      module: AppModule,
      controllers: [ConversationController],
      providers: [
        { provide: Database, useFactory: () => new Database(config.DATABASE_URL) },
        { provide: ChatModel, useFactory: () => createModel(config) },
        {
          provide: ModelBudget,
          inject: [Database],
          useFactory: (database: Database) =>
            new ModelBudget(database, {
              dailyUnits: config.MODEL_DAILY_UNITS,
              unitsPerMillionInputTokens: config.MODEL_UNITS_PER_M_INPUT,
              unitsPerMillionOutputTokens: config.MODEL_UNITS_PER_M_OUTPUT,
              usdPerUnit: config.MODEL_USD_PER_UNIT,
            }),
        },
        {
          provide: VisitorLimit,
          inject: [Database],
          useFactory: (database: Database) =>
            new VisitorLimit(database, {
              conversationsPerDay: config.VISITOR_DAILY_CONVERSATIONS,
              websiteKey: config.WEBSITE_KEY,
            }),
        },
        { provide: TurnTracer, useFactory: () => createTracer(config) },
        ConversationRepository,
        StepRunner,
        ConversationService,
        { provide: APP_FILTER, useClass: ApiErrorFilter },
      ],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(continueTrace).forRoutes(ConversationController);
  }
}

function createModel(config: Config): ChatModel {
  if (config.MODEL === 'scripted') return new ScriptedModel(700);
  return new OpenAiCompatibleModel({
    baseUrl: config.MODEL_BASE_URL!,
    apiKey: config.MODEL_API_KEY,
    model: config.MODEL_NAME!,
    timeoutMs: config.MODEL_TIMEOUT_MS,
  });
}

function createTracer(config: Config): TurnTracer {
  if (!config.LANGFUSE_PUBLIC_KEY || !config.LANGFUSE_SECRET_KEY) return new NoTracer();
  return new LangfuseTracer({
    publicKey: config.LANGFUSE_PUBLIC_KEY,
    secretKey: config.LANGFUSE_SECRET_KEY,
    baseUrl: config.LANGFUSE_BASE_URL,
    environment: config.LANGFUSE_TRACING_ENVIRONMENT,
    release: config.VERCEL_GIT_COMMIT_SHA,
  });
}
