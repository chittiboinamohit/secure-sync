import aiService from '../services/ai.service.js';
import collabService from '../services/collab.service.js';
import Conversation from '../models/Conversation.js';
import PrivateMessage from '../models/PrivateMessage.js';
import ApiError from '../utils/ApiError.js';

export const getDocSuggestions = async (req, res, next) => {
  try {
    const { documentId } = req.body;
    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    // Verify user owns or collaborates on the document before generating suggestions
    const document = await collabService.getDocumentById(documentId, req.user.id);
    
    const suggestions = await aiService.generateSuggestions(document.title, document.content);
    return res.status(200).json({ suggestions });
  } catch (error) {
    next(error);
  }
};

export const chatCopilot = async (req, res, next) => {
  try {
    const { documentId, message, history } = req.body;
    if (!documentId || !message) {
      return res.status(400).json({ message: 'Document ID and message content are required' });
    }

    // Verify user owns or collaborates on the document
    const document = await collabService.getDocumentById(documentId, req.user.id);

    const reply = await aiService.chatWithCopilot(
      document.title, 
      document.content, 
      message, 
      history || []
    );

    return res.status(200).json({ reply });
  } catch (error) {
    next(error);
  }
};

/**
 * Controller to fetch smart replies based on private conversation history.
 * Enforces strict user privacy by checking conversation membership.
 */
export const getSmartReplies = async (req, res, next) => {
  try {
    const { conversationId } = req.body;
    if (!conversationId) {
      return res.status(400).json({ message: 'Conversation ID is required' });
    }

    // 1. Authorize: Check if requesting user is a participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const isParticipant = conversation.participants.some(
      pId => pId.toString() === req.user.id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({ message: 'Access denied. You are not a participant in this conversation.' });
    }

    // 2. Fetch the last 8 messages for context
    const history = await PrivateMessage.find({ conversationId })
      .populate('sender', 'name username')
      .sort({ createdAt: -1 })
      .limit(8);

    // Reverse to chronological order for the prompt
    history.reverse();

    const smartReplies = await aiService.generateContextualSmartReplies(history);
    return res.status(200).json({ smartReplies });
  } catch (error) {
    next(error);
  }
};

/**
 * Controller to summarize a private chat thread.
 * Enforces strict user privacy checks.
 */
export const summarizeChat = async (req, res, next) => {
  try {
    const { conversationId } = req.body;
    if (!conversationId) {
      return res.status(400).json({ message: 'Conversation ID is required' });
    }

    // 1. Authorize: Check if requesting user is a participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const isParticipant = conversation.participants.some(
      pId => pId.toString() === req.user.id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({ message: 'Access denied. You are not a participant in this conversation.' });
    }

    // 2. Fetch last 100 messages for a cost-effective, high-quality summary
    const history = await PrivateMessage.find({ conversationId })
      .populate('sender', 'name username')
      .sort({ createdAt: -1 })
      .limit(100);

    history.reverse();

    if (history.length === 0) {
      return res.status(400).json({ message: 'No messages found to summarize' });
    }

    const summary = await aiService.generateChatSummary(history);
    return res.status(200).json({ summary });
  } catch (error) {
    next(error);
  }
};

export default {
  getDocSuggestions,
  chatCopilot,
  getSmartReplies,
  summarizeChat,
};
