import privateChatService from '../services/privateChat.service.js';

export const getOrCreateChat = async (req, res, next) => {
  try {
    const { recipientId } = req.body;
    if (!recipientId) {
      return res.status(400).json({ message: 'Recipient User ID is required' });
    }

    const conversation = await privateChatService.getOrCreateConversation(req.user.id, recipientId);
    return res.status(200).json({ conversation });
  } catch (error) {
    next(error);
  }
};

export const listChats = async (req, res, next) => {
  try {
    const conversations = await privateChatService.listUserConversations(req.user.id);
    return res.status(200).json({ conversations });
  } catch (error) {
    next(error);
  }
};

export const getChatMessages = async (req, res, next) => {
  try {
    const messages = await privateChatService.getConversationMessages(req.params.id, req.user.id);
    return res.status(200).json({ messages });
  } catch (error) {
    next(error);
  }
};

export const readChatMessages = async (req, res, next) => {
  try {
    await privateChatService.markConversationAsRead(req.params.id, req.user.id);
    return res.status(200).json({ status: 'success', message: 'Conversation marked as read' });
  } catch (error) {
    next(error);
  }
};

export default {
  getOrCreateChat,
  listChats,
  getChatMessages,
  readChatMessages
};
