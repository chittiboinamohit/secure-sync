import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useSocket } from '../../../context/SocketContext.jsx';
import { SOCKET_EVENTS } from '../../../constants/socketEvents.js';
import axios from 'axios';
import { ArrowLeft, Send, Sparkles, UserPlus, Users, Loader2, Compass } from 'lucide-react';

export const WorkspacePage = () => {
  const { id: documentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  // Document states
  const [doc, setDoc] = useState(null);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);

  // Collaborators cursor presence map: { userId: { x, y, username } }
  const [cursors, setCursors] = useState({});
  const [typingUsers, setTypingUsers] = useState({});
  const editorRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // AI Copilot state
  const [aiSuggestions, setAiSuggestions] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiChat, setAiChat] = useState([]);
  const [aiInput, setAiInput] = useState('');
  const [chatHistory, setChatHistory] = useState([]);

  const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  useEffect(() => {
    fetchDocument();
  }, [documentId]);

  useEffect(() => {
    if (!socket || !connected) return;

    // 1. Join the document realtime room
    socket.emit(SOCKET_EVENTS.JOIN_DOCUMENT, documentId);

    // 2. Listen to incoming collaborator edits
    socket.on(SOCKET_EVENTS.DOCUMENT_EDIT, ({ content: incomingContent }) => {
      setContent(incomingContent);
    });

    // 3. Listen to incoming cursor updates
    socket.on(SOCKET_EVENTS.CURSOR_MOVE, ({ userId, cursorPosition }) => {
      setCursors(prev => ({
        ...prev,
        [userId]: cursorPosition
      }));
    });

    // 4. Listen to typing indicators
    socket.on(SOCKET_EVENTS.TYPING_START, ({ userId, username }) => {
      setTypingUsers(prev => ({ ...prev, [userId]: username }));
    });

    socket.on(SOCKET_EVENTS.TYPING_STOP, ({ userId }) => {
      setTypingUsers(prev => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    });

    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_DOCUMENT, documentId);
      socket.off(SOCKET_EVENTS.DOCUMENT_EDIT);
      socket.off(SOCKET_EVENTS.CURSOR_MOVE);
      socket.off(SOCKET_EVENTS.TYPING_START);
      socket.off(SOCKET_EVENTS.TYPING_STOP);
    };
  }, [socket, connected, documentId]);

  const fetchDocument = async () => {
    try {
      const response = await axios.get(`${API_URL}/documents/${documentId}`);
      setDoc(response.data.document);
      setContent(response.data.document.content);
    } catch (err) {
      alert('Error accessing document workspace');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  // Broadcast text updates to other connected room members
  const handleContentChange = (e) => {
    const nextContent = e.target.value;
    setContent(nextContent);
    
    if (socket) {
      socket.emit(SOCKET_EVENTS.DOCUMENT_EDIT, { documentId, content: nextContent });

      // Signal that this user is typing
      socket.emit(SOCKET_EVENTS.TYPING_START, { documentId, username: user?.username });

      // Idle debouncer: stop typing signal after 1.5 seconds of inactivity
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit(SOCKET_EVENTS.TYPING_STOP, { documentId });
      }, 1500);
    }
  };

  // Broadcast cursor updates on click/typing inside the textarea
  const handleCursorTracking = (e) => {
    if (!socket) return;
    
    // Simplistic cursor index tracking for text editors
    const selectionStart = e.target.selectionStart;
    socket.emit(SOCKET_EVENTS.CURSOR_MOVE, {
      documentId,
      cursorPosition: {
        index: selectionStart,
        username: user?.username,
        color: '#a78bfa'
      }
    });
  };

  const handleInvite = async () => {
    const email = prompt('Enter collaborator email to invite:');
    if (!email) return;

    try {
      await axios.post(`${API_URL}/documents/${documentId}/collaborate`, { email });
      alert('Collaborator added successfully!');
      fetchDocument();
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding collaborator');
    }
  };

  // Trigger Gemini AI editor suggestions
  const fetchAISuggestions = async () => {
    setAiLoading(true);
    try {
      const response = await axios.post(`${API_URL}/ai/suggestions`, { documentId });
      setAiSuggestions(response.data.suggestions);
    } catch (err) {
      setAiSuggestions('AI assistant failed to review document: ' + (err.response?.data?.message || err.message));
    } finally {
      setAiLoading(false);
    }
  };

  // Chat with Gemini AI Copilot contextually about the document
  const handleAIChatSubmit = async (e) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userMessage = { role: 'user', content: aiInput };
    setAiChat(prev => [...prev, userMessage]);
    setAiInput('');
    setAiLoading(true);

    try {
      const response = await axios.post(`${API_URL}/ai/chat`, {
        documentId,
        message: aiInput,
        history: chatHistory
      });

      const aiResponse = { role: 'model', content: response.data.reply };
      setAiChat(prev => [...prev, aiResponse]);
      setChatHistory(prev => [...prev, userMessage, aiResponse]);
    } catch (err) {
      setAiChat(prev => [...prev, { role: 'system', content: 'AI assistant error. Please try again.' }]);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Loader2 size={36} className="float-animation" />
      </div>
    );
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Workspace top toolbar */}
      <header className="glass-panel" style={{
        margin: '1rem',
        borderRadius: 'var(--radius)',
        padding: '0.75rem 1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/')} style={{ padding: '0.5rem' }}>
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 style={{ fontSize: '1.1rem', fontWeight: 600 }}>{doc?.title}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.125rem' }}>
              <div style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: connected ? '#10b981' : '#ef4444'
              }} />
              <span style={{ fontSize: '0.7rem', color: 'hsl(var(--muted-foreground))' }}>
                {connected ? 'Sync Connected' : 'Offline Mode'}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Active room status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={16} style={{ color: 'hsl(var(--muted-foreground))' }} />
            <span style={{ fontSize: '0.8rem', color: 'hsl(var(--muted-foreground))' }}>
              {doc?.collaborators?.length || 1} members
            </span>
          </div>

          <button className="btn btn-secondary" onClick={handleInvite} style={{ padding: '0.5rem 1rem' }}>
            <UserPlus size={16} /> Invite
          </button>
        </div>
      </header>

      {/* Editor & AI Workspace Area */}
      <div style={{ flex: 1, display: 'flex', padding: '0 1rem 1rem 1rem', gap: '1rem', overflow: 'hidden' }}>
        
        {/* Collaborative Text Canvas */}
        <section className="glass-panel" style={{
          flex: 2,
          display: 'flex',
          flexDirection: 'column',
          padding: '1.5rem',
          position: 'relative'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))' }}>
            <span>Collaborator Canvas</span>
            <span>Autosync enabled</span>
          </div>

          <textarea
            ref={editorRef}
            value={content}
            onChange={handleContentChange}
            onKeyUp={handleCursorTracking}
            onClick={handleCursorTracking}
            placeholder="Start typing your realtime collaborative ideas here..."
            style={{
              flex: 1,
              backgroundColor: 'transparent',
              border: 'none',
              resize: 'none',
              outline: 'none',
              color: 'hsl(var(--foreground))',
              fontSize: '1rem',
              lineHeight: '1.6',
              fontFamily: 'inherit'
            }}
          />

          {/* Simple active cursor indicator preview */}
          {Object.keys(cursors).map(userId => {
            const cursor = cursors[userId];
            if (!cursor) return null;
            return (
              <div key={userId} style={{
                position: 'absolute',
                bottom: '1rem',
                right: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                backgroundColor: 'rgba(124, 58, 237, 0.1)',
                padding: '4px 8px',
                borderRadius: '4px',
                border: '1px solid rgba(124, 58, 237, 0.2)',
                fontSize: '0.7rem'
              }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: cursor.color || '#a78bfa' }} />
                <span>{cursor.username} is editing</span>
              </div>
            );
          })}

          {/* Realtime active typing indicators list */}
          {Object.keys(typingUsers).length > 0 && (
            <div style={{
              position: 'absolute',
              bottom: '1rem',
              left: '1.5rem',
              fontSize: '0.75rem',
              color: '#a78bfa',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontStyle: 'italic',
              backgroundColor: 'rgba(124, 58, 237, 0.05)',
              padding: '6px 12px',
              borderRadius: '9999px',
              border: '1px solid rgba(124, 58, 237, 0.15)',
              boxShadow: '0 0 10px rgba(124, 58, 237, 0.15)'
            }}>
              <Loader2 size={12} className="float-animation" />
              <span>
                {Object.values(typingUsers).join(', ')} {Object.keys(typingUsers).length === 1 ? 'is' : 'are'} typing...
              </span>
            </div>
          )}
        </section>

        {/* AI Assistant Sidebar (AI integration structure) */}
        <aside className="glass-panel" style={{
          flex: 1,
          maxWidth: '400px',
          display: 'flex',
          flexDirection: 'column',
          padding: '1.5rem',
          gap: '1.25rem',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '0.75rem' }}>
            <Sparkles size={18} style={{ color: '#a78bfa' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Gemini Copilot</h3>
          </div>

          {/* Tab Selection panels */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
            
            {/* AI Review button widget */}
            <div>
              <button
                className="btn btn-secondary"
                onClick={fetchAISuggestions}
                disabled={aiLoading}
                style={{ width: '100%', fontSize: '0.8rem', padding: '0.5rem' }}
              >
                {aiLoading ? <Loader2 size={14} className="float-animation" /> : <Compass size={14} />} 
                Review Text with AI
              </button>

              {aiSuggestions && (
                <div className="glass-panel" style={{
                  marginTop: '0.75rem',
                  padding: '1rem',
                  fontSize: '0.8rem',
                  backgroundColor: 'rgba(124,58,237,0.03)',
                  whiteSpace: 'pre-wrap',
                  lineHeight: '1.5'
                }}>
                  {aiSuggestions}
                </div>
              )}
            </div>

            {/* Chat widget panel */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem', minHeight: '150px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>
                Ask AI about document
              </span>
              
              <div style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.1)',
                borderRadius: 'var(--radius)',
                padding: '0.75rem',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                fontSize: '0.8rem'
              }}>
                {aiChat.length === 0 ? (
                  <p style={{ color: 'hsl(var(--muted-foreground))', textAlign: 'center', marginTop: '2rem' }}>
                    Ask Gemini to draft outlines, rewrite paragraphs, or brainstorm!
                  </p>
                ) : (
                  aiChat.map((msg, idx) => (
                    <div key={idx} style={{
                      alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      backgroundColor: msg.role === 'user' ? '#7c3aed' : 'rgba(255,255,255,0.04)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      maxWidth: '85%',
                      whiteSpace: 'pre-wrap'
                    }}>
                      {msg.content}
                    </div>
                  ))
                )}
                {aiLoading && !aiSuggestions && (
                  <div style={{ display: 'flex', gap: '0.25rem', padding: '0.25rem' }}>
                    <div className="presence-avatar" style={{ width: '8px', height: '8px' }} />
                    <div className="presence-avatar" style={{ width: '8px', height: '8px', animationDelay: '0.2s' }} />
                    <div className="presence-avatar" style={{ width: '8px', height: '8px', animationDelay: '0.4s' }} />
                  </div>
                )}
              </div>

              <form onSubmit={handleAIChatSubmit} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Ask copilot..."
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(255,255,255,0.03)',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 'var(--radius)',
                    padding: '0.5rem 0.75rem',
                    color: 'hsl(var(--foreground))',
                    fontSize: '0.8rem',
                    outline: 'none'
                  }}
                />
                <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem' }}>
                  <Send size={14} />
                </button>
              </form>
            </div>

          </div>
        </aside>

      </div>
    </div>
  );
};

export default WorkspacePage;
