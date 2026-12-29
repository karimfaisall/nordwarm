import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  customerMessageSchema,
  staffDecisionSchema,
  startConversationSchema,
  type ConversationView,
  type CustomerMessage,
  type StaffDecision,
} from '@nordwarm/contracts';
import type { z } from 'zod';
import { ZodPipe } from '../http/zod.pipe.js';
import { ConversationService } from './conversation.service.js';

@Controller('conversations')
export class ConversationController {
  constructor(private readonly conversations: ConversationService) {}

  @Post()
  start(
    @Body(new ZodPipe(startConversationSchema)) body: z.output<typeof startConversationSchema>,
    @Headers('x-visitor-address') address?: string,
    @Headers('x-website-key') websiteKey?: string,
  ): Promise<ConversationView> {
    return this.conversations.start(body, { address, websiteKey });
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<ConversationView> {
    return this.conversations.get(id);
  }

  @Post(':id/messages')
  say(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(customerMessageSchema)) body: CustomerMessage,
  ): Promise<ConversationView> {
    return this.conversations.say(id, body.message);
  }

  @Post(':id/decision')
  decide(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(staffDecisionSchema)) body: StaffDecision,
  ): Promise<ConversationView> {
    return this.conversations.decide(id, body.approved);
  }

  @Post(':id/advance')
  @HttpCode(200)
  advance(@Param('id', ParseUUIDPipe) id: string): Promise<ConversationView> {
    return this.conversations.advance(id);
  }

  @Post(':id/crash')
  @HttpCode(200)
  crash(@Param('id', ParseUUIDPipe) id: string): Promise<ConversationView> {
    return this.conversations.crash(id);
  }
}
