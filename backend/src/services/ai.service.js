import { getAI } from '../config/ai.js';
import ApiError from '../utils/ApiError.js';
import logger from '../utils/logger.js';

export const generateSuggestions = async (docTitle, docContent) => {
  const ai = getAI();
  if (!ai) {
    throw new ApiError(503, 'AI copilot system is offline. Please check config.');
  }

  const prompt = `
    You are an expert editor AI helping a user with their document.
    Document Title: "${docTitle}"
    Document Content:
    ---
    ${docContent || '[Empty Document]'}
    ---
    
    Please analyze the text and provide 3-4 constructive, short, action-oriented editing suggestions (e.g. improvements in tone, formatting, structure, or grammar).
    Format your response in neat, bulleted markdown suitable for a widget sidebar.
  `;

  try {
    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    logger.error(`Failed to generate document suggestions: ${error.message}`);
    throw new ApiError(500, `AI Model prediction failed: ${error.message}`);
  }
};

export const chatWithCopilot = async (docTitle, docContent, chatMessage, history = []) => {
  const ai = getAI();
  if (!ai) {
    throw new ApiError(503, 'AI copilot system is offline.');
  }

  // Injecting document context into prompt instructions
  const prompt = `
    You are an intelligent AI Copilot helping a collaborator inside a realtime document workspace.
    Document Title: "${docTitle}"
    Current Document Content:
    ---
    ${docContent || '[Empty Document]'}
    ---

    Here is the chat history:
    ${history.map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`).join('\n')}

    Collaborator's request: "${chatMessage}"
    
    Respond helpfully. Keep your response concise, friendly, and structured.
  `;

  try {
    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    logger.error(`AI Copilot chat failed: ${error.message}`);
    throw new ApiError(500, `AI Copilot chat operation failed: ${error.message}`);
  }
};

/**
 * AI Smart Replies Generator
 * Feeds last 5-8 chat messages to Gemini to formulate 3 quick responses.
 */
export const generateContextualSmartReplies = async (chatHistory = []) => {
  const ai = getAI();
  if (!ai) {
    throw new ApiError(503, 'AI system is offline.');
  }

  if (!chatHistory || chatHistory.length === 0) {
    return ["Hello!", "How can I help?", "Hey there!"];
  }

  // Format the thread chronology
  const threadContext = chatHistory
    .map(msg => `${msg.sender?.name || msg.sender?.username || 'User'}: ${msg.content}`)
    .join('\n');

  const prompt = `
    Analyze the following recent chat messages in a collaboration thread:
    ---
    ${threadContext}
    ---

    Formulate exactly 3 natural, highly conversational, friendly, and short (under 5 words) response suggestions suited for the recipient of the last message to click and send instantly.
    
    CRITICAL: You must return ONLY a raw, valid JSON array of 3 strings. Example: ["Got it!", "I'm looking into it.", "Sounds good!"].
    Do NOT include markdown formatting, code blocks (such as \`\`\`json), or any other explanatory text. Output ONLY the raw JSON array.
  `;

  try {
    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const rawText = response.text().trim();

    // Secure JSON stripping in case LLM outputs markdown wrappers
    let cleanJson = rawText;
    if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson.replace(/^```(json)?/, '').replace(/```$/, '').trim();
    }

    try {
      const parsed = JSON.parse(cleanJson);
      if (Array.isArray(parsed)) {
        return parsed.slice(0, 3);
      }
    } catch (parseErr) {
      logger.warn(`Failed parsing smart replies JSON, falling back. Raw text was: ${rawText}`);
    }

    // Default backup replies
    return ["Got it!", "Thanks for updating me.", "Understood!"];
  } catch (error) {
    logger.error(`Failed to generate smart replies: ${error.message}`);
    throw new ApiError(500, `AI Smart Replies failed: ${error.message}`);
  }
};

/**
 * AI Chat Summarizer
 * Compiles a comprehensive markdown recap highlighting topics and action points.
 */
export const generateChatSummary = async (chatHistory = []) => {
  const ai = getAI();
  if (!ai) {
    throw new ApiError(503, 'AI system is offline.');
  }

  if (!chatHistory || chatHistory.length === 0) {
    throw new ApiError(400, 'No messages found to summarize.');
  }

  const threadContext = chatHistory
    .map(msg => `${msg.sender?.name || msg.sender?.username || 'User'}: ${msg.content}`)
    .join('\n');

  const prompt = `
    You are an AI meeting assistant. Review the following chronological chat log between collaborators:
    ---
    ${threadContext}
    ---

    Provide a concise, professional, bulleted summary of this chat thread in clean markdown. 
    It must include:
    1. **Core Discussion Topics** (Brief overview of what was discussed)
    2. **Key Decisions Made** (Any agreements reached)
    3. **Action Items & Next Steps** (Assigned duties and clear open actions)

    Keep the summary extremely concise, actionable, and structured.
  `;

  try {
    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    logger.error(`AI Chat Summarization failed: ${error.message}`);
    throw new ApiError(500, `AI Summarization failed: ${error.message}`);
  }
};

export default {
  generateSuggestions,
  chatWithCopilot,
  generateContextualSmartReplies,
  generateChatSummary,
};
