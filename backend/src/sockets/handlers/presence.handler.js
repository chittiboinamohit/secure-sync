import { SOCKET_EVENTS } from '../../constants/socketEvents.js';

export const registerPresenceHandlers = (io, socket) => {
  // Capture cursor position updates (e.g. coordinates or editor character index)
  socket.on(SOCKET_EVENTS.CURSOR_MOVE, ({ documentId, cursorPosition }) => {
    if (!documentId) return;

    // Broadcast cursor parameters to other editors to draw virtual cursor overlays
    socket.to(documentId).emit(SOCKET_EVENTS.CURSOR_MOVE, {
      userId: socket.user.id,
      cursorPosition,
    });
  });

  // Capture when a collaborator begins typing inside the canvas
  socket.on(SOCKET_EVENTS.TYPING_START, ({ documentId, username }) => {
    if (!documentId) return;
    socket.to(documentId).emit(SOCKET_EVENTS.TYPING_START, {
      userId: socket.user.id,
      username,
    });
  });

  // Capture when a collaborator stops typing or blurs the editor
  socket.on(SOCKET_EVENTS.TYPING_STOP, ({ documentId }) => {
    if (!documentId) return;
    socket.to(documentId).emit(SOCKET_EVENTS.TYPING_STOP, {
      userId: socket.user.id,
    });
  });
};

export default registerPresenceHandlers;
