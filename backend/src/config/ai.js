import { GoogleGenerativeAI } from '@google/generative-ai';
import logger from '../utils/logger.js';

let aiInstance = null;

export const initAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    logger.warn('GEMINI_API_KEY is not defined in the environment. AI integrations will be offline.');
    return null;
  }

  try {
    // Correct instantiation for the official @google/generative-ai SDK class
    aiInstance = new GoogleGenerativeAI(apiKey);
    logger.info('Google Generative AI SDK client initialized successfully');
    return aiInstance;
  } catch (error) {
    logger.error(`Error initializing Google Generative AI SDK: ${error.message}`);
    return null;
  }
};

export const getAI = () => {
  return aiInstance;
};

export default { initAI, getAI };
