export const SOCKET_EVENTS = {
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  
  // Realtime document sync
  JOIN_DOCUMENT: 'join-document',
  LEAVE_DOCUMENT: 'leave-document',
  DOCUMENT_EDIT: 'document-edit',
  DOCUMENT_SAVED: 'document-saved',
  
  // Live collaborative chat
  SEND_MESSAGE: 'send-message',
  RECEIVE_MESSAGE: 'receive-message',
  
  // Collaborative presence and cursors
  CURSOR_MOVE: 'cursor-move',
  USER_ONLINE: 'user-online',
  USER_OFFLINE: 'user-offline',
  TYPING_START: 'typing-start',
  TYPING_STOP: 'typing-stop',
  
  // Core issues
  ERROR: 'error'
};

export default SOCKET_EVENTS;
