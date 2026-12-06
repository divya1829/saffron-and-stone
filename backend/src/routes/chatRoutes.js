import { Router } from 'express';
import { z } from 'zod';
import {
  CHAT_SUGGESTED_QUESTIONS,
  processRestaurantChat
} from '../services/aiService.js';
import { env, isOpenAIConfigured } from '../config/env.js';
import { validateBody } from '../middleware/validate.js';
import { aiChatLimiter } from '../middleware/rateLimit.js';

const router = Router();

const chatSchema = z.object({
  sessionId: z.string().trim().min(4).max(100),
  message: z.string().trim().min(1, 'Please enter a message.').max(1000)
});

router.get('/suggestions', (_req, res) => {
  res.json({
    mode: isOpenAIConfigured() ? 'openai_live' : 'demo_rule_based',
    appMode: env.appMode,
    configured: true,
    openaiConfigured: isOpenAIConfigured(),
    suggestedQuestions: CHAT_SUGGESTED_QUESTIONS
  });
});

router.post('/', aiChatLimiter, validateBody(chatSchema), async (req, res, next) => {
  try {
    const result = await processRestaurantChat(req.validatedBody);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
