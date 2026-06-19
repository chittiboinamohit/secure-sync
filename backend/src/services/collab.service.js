import Document from '../models/Document.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

export const createDocument = async (title, ownerId) => {
  const document = await Document.create({
    title: title || 'Untitled Document',
    owner: ownerId,
    collaborators: [ownerId],
  });
  return document;
};

export const getUserDocuments = async (userId) => {
  // Returns documents where the user is either the owner or a collaborator
  return await Document.find({
    $or: [{ owner: userId }, { collaborators: userId }],
  }).populate('owner', 'username email');
};

export const getDocumentById = async (docId, userId) => {
  const document = await Document.findById(docId)
    .populate('owner', 'username email')
    .populate('collaborators', 'username email');

  if (!document) {
    throw new ApiError(404, 'Document not found');
  }

  // Authorize check: user must be owner or collaborator to access
  const isAuthorized = 
    (document.owner && document.owner._id.toString() === userId.toString()) ||
    document.collaborators.some(collab => collab && collab._id && collab._id.toString() === userId.toString());

  if (!isAuthorized) {
    throw new ApiError(403, 'You do not have access to view this document');
  }

  return document;
};

export const updateDocumentContent = async (docId, content, userId) => {
  const document = await getDocumentById(docId, userId);
  document.content = content;
  document.version += 1; // Increment concurrency version control
  await document.save();
  return document;
};

export const addCollaborator = async (docId, collaboratorEmail, ownerId) => {
  const document = await Document.findById(docId);
  if (!document) {
    throw new ApiError(404, 'Document not found');
  }

  // Only the owner of the document can add collaborators
  if (document.owner.toString() !== ownerId.toString()) {
    throw new ApiError(403, 'Only the document owner can add collaborators');
  }

  // Look up collaborator by email
  const collaborator = await User.findOne({ email: collaboratorEmail });
  if (!collaborator) {
    throw new ApiError(404, 'Collaborator email not found');
  }

  if (document.collaborators.includes(collaborator._id)) {
    throw new ApiError(400, 'User is already a collaborator on this document');
  }

  document.collaborators.push(collaborator._id);
  await document.save();

  return await document.populate('collaborators', 'username email');
};

export default {
  createDocument,
  getUserDocuments,
  getDocumentById,
  updateDocumentContent,
  addCollaborator,
};
