import collabService from '../services/collab.service.js';

export const createDoc = async (req, res, next) => {
  try {
    const { title } = req.body;
    const document = await collabService.createDocument(title, req.user.id);
    return res.status(201).json({ document });
  } catch (error) {
    next(error);
  }
};

export const getDocs = async (req, res, next) => {
  try {
    const documents = await collabService.getUserDocuments(req.user.id);
    return res.status(200).json({ documents });
  } catch (error) {
    next(error);
  }
};

export const getDoc = async (req, res, next) => {
  try {
    const document = await collabService.getDocumentById(req.params.id, req.user.id);
    return res.status(200).json({ document });
  } catch (error) {
    next(error);
  }
};

export const updateDoc = async (req, res, next) => {
  try {
    const { content } = req.body;
    const document = await collabService.updateDocumentContent(req.params.id, content, req.user.id);
    return res.status(200).json({ document });
  } catch (error) {
    next(error);
  }
};

export const inviteCollaborator = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Collaborator email is required' });
    }
    const document = await collabService.addCollaborator(req.params.id, email, req.user.id);
    return res.status(200).json({
      message: 'Collaborator added successfully',
      document,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createDoc,
  getDocs,
  getDoc,
  updateDoc,
  inviteCollaborator,
};
