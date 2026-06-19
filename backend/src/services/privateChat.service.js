import Conversation from '../models/Conversation.js';
import PrivateMessage from '../models/PrivateMessage.js';
import ApiError from '../utils/ApiError.js';

export const getOrCreateConversation = async (user1, user2) => {
  if (!user1 || !user2) {
    throw new ApiError(400, 'Two conversation participants are required');
  }

  // Look for conversation matching both participants strictly
  let conversation = await Conversation.findOne({
    participants: { $all: [user1, user2] }
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [user1, user2]
    });
  }

  return conversation.populate('participants', 'username email avatar');
};

export const listUserConversations = async (userId) => {
  return await Conversation.find({
    participants: userId
  })
    .populate('participants', 'username email avatar')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'username' }
    })
    .sort({ updatedAt: -1 }); // Order by newest updates first
};

export const getConversationMessages = async (conversationId, userId) => {
  // Authorize check: user must be one of the participants
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new ApiError(404, 'Conversation thread not found');
  }

  const isParticipant = conversation.participants.some(
    pId => pId.toString() === userId.toString()
  );

  if (!isParticipant) {
    throw new ApiError(403, 'You do not have access to view this conversation');
  }

  return await PrivateMessage.find({ conversationId })
    .populate('sender', 'username email avatar')
    .sort({ createdAt: 1 }); // Chronological order
};

export const sendPrivateMessage = async (conversationId, senderId, content) => {
  if (!content || !content.trim()) {
    throw new ApiError(400, 'Message content cannot be empty');
  }

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new ApiError(404, 'Conversation thread not found');
  }

  const isParticipant = conversation.participants.some(
    pId => pId.toString() === senderId.toString()
  );

  if (!isParticipant) {
    throw new ApiError(403, 'You are not a participant in this conversation thread');
  }

  const message = await PrivateMessage.create({
    conversationId,
    sender: senderId,
    content
  });

  // Update last message preview inside the Conversation entity
  conversation.lastMessage = message._id;
  await conversation.save();

  return await message.populate('sender', 'username email avatar');
};

export const markConversationAsRead = async (conversationId, userId) => {
  const result = await PrivateMessage.updateMany(
    {
      conversationId,
      sender: { $ne: userId }, // Mark incoming unread messages sent by the *other* participant
      read: false
    },
    {
      $set: { read: true, readAt: new Date() }
    }
  );

  return result;
};

export default {
  getOrCreateConversation,
  listUserConversations,
  getConversationMessages,
  sendPrivateMessage,
  markConversationAsRead
};
