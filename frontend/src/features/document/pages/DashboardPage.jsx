import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useSocket } from '../../../context/SocketContext.jsx';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, Search, Radio, LogOut, MessageSquare, 
  User, Check, CheckCheck, Loader2, Smile
} from 'lucide-react';

export const DashboardPage = () => {
  const { user, logout } = useAuth();
  const { socket, connected } = useSocket();

  // Chat states
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // Selected Conversation object
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // User search states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // Real-time states
  const [typingUsers, setTypingUsers] = useState({}); // { conversationId: { username } }
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  // 1. Initial Load: Fetch active conversation threads
  useEffect(() => {
    fetchConversations();
  }, []);

  // 2. Setup global Socket listeners for real-time DM flow
  useEffect(() => {
    if (!socket || !connected) return;

    // Listen to real-time incoming DMs
    socket.on('receive-private-message', (incomingMessage) => {
      // If the incoming message belongs to our currently opened chat thread
      if (activeChat && incomingMessage.conversationId === activeChat._id) {
        setMessages(prev => [...prev, incomingMessage]);
        scrollToBottom();
        // Immediately notify backend that we've read it
        socket.emit('mark-conversation-read', { conversationId: activeChat._id });
        axios.post(`${API_URL}/conversations/${activeChat._id}/read`).catch(() => {});
      } else {
        // Increment unread count locally or update conversation previews
        setConversations(prev => {
          return prev.map(c => {
            if (c._id === incomingMessage.conversationId) {
              return {
                ...c,
                lastMessage: incomingMessage,
                updatedAt: new Date().toISOString(),
                unreadCount: (c.unreadCount || 0) + 1
              };
            }
            return c;
          }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        });
      }
    });

    // Listen to background Direct Message notifications
    socket.on('new-message-notification', ({ conversationId, messagePreview }) => {
      // If we don't have this conversation preview listed yet, fetch the whole list again
      const exists = conversations.some(c => c._id === conversationId);
      if (!exists) {
        fetchConversations();
      } else {
        setConversations(prev => {
          return prev.map(c => {
            if (c._id === conversationId) {
              return {
                ...c,
                lastMessage: messagePreview,
                updatedAt: new Date().toISOString()
              };
            }
            return c;
          }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        });
      }
    });

    // Listen to direct message typing indicators
    socket.on('dm-typing-start', ({ userId, username }) => {
      setTypingUsers(prev => ({
        ...prev,
        [userId]: username
      }));
    });

    socket.on('dm-typing-stop', ({ userId }) => {
      setTypingUsers(prev => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    });

    // Listen to live read receipts
    socket.on('conversation-read', ({ conversationId, readBy }) => {
      if (activeChat && conversationId === activeChat._id) {
        setMessages(prev => 
          prev.map(msg => msg.sender._id === readBy ? msg : { ...msg, read: true })
        );
      }
      setConversations(prev => 
        prev.map(c => c._id === conversationId ? { ...c, lastMessage: c.lastMessage ? { ...c.lastMessage, read: true } : null } : c)
      );
    });

    // Listen to global user online/offline presence changes
    socket.on('user-presence-change', ({ userId, isOnline, lastSeen }) => {
      // Update presence flags inside active conversations list
      setConversations(prev => {
        return prev.map(c => {
          const updatedParticipants = c.participants.map(p => {
            if (p._id === userId) {
              return { ...p, isOnline, lastSeen };
            }
            return p;
          });
          return { ...c, participants: updatedParticipants };
        });
      });

      // Update presence flags inside selected active chat header
      if (activeChat) {
        const isTarget = activeChat.participants.some(p => p._id === userId);
        if (isTarget) {
          setActiveChat(prev => {
            const updatedParticipants = prev.participants.map(p => {
              if (p._id === userId) {
                return { ...p, isOnline, lastSeen };
              }
              return p;
            });
            return { ...prev, participants: updatedParticipants };
          });
        }
      }
    });

    return () => {
      socket.off('receive-private-message');
      socket.off('new-message-notification');
      socket.off('dm-typing-start');
      socket.off('dm-typing-stop');
      socket.off('conversation-read');
      socket.off('user-presence-change');
    };
  }, [socket, connected, activeChat, conversations]);

  // 3. Scroll helper
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  // 4. Fetch user's active direct messaging threads
  const fetchConversations = async () => {
    try {
      const response = await axios.get(`${API_URL}/conversations`);
      setConversations(response.data.conversations || []);
    } catch (err) {
      console.error('Failed to load chat conversations:', err);
    } finally {
      setLoadingChats(false);
    }
  };

  // 5. Query the case-insensitive database search endpoint
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (searchQuery.trim().length > 0) {
        searchUsers();
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const searchUsers = async () => {
    setSearching(true);
    try {
      const response = await axios.get(`${API_URL}/auth/users/search?q=${searchQuery}`);
      setSearchResults(response.data.users || []);
    } catch (err) {
      console.error('Error searching active users:', err);
    } finally {
      setSearching(false);
    }
  };

  // 6. Start a new DM thread or select an existing one
  const handleSelectUser = async (recipient) => {
    try {
      const response = await axios.post(`${API_URL}/conversations`, { recipientId: recipient._id });
      const conversation = response.data.conversation;
      
      // Clear search
      setSearchQuery('');
      setSearchResults([]);

      // Select and open chat thread
      handleSelectChat(conversation);
      // Fetch latest list
      fetchConversations();
    } catch (err) {
      alert('Failed to establish direct message channel');
    }
  };

  // 7. Select and open a direct messaging conversation
  const handleSelectChat = async (conversation) => {
    // Leave previous room if any
    if (activeChat && socket) {
      socket.emit('leave-conversation', activeChat._id);
    }

    setActiveChat(conversation);
    setLoadingMessages(true);
    setMessages([]);

    try {
      const response = await axios.get(`${API_URL}/conversations/${conversation._id}/messages`);
      setMessages(response.data.messages || []);
      
      // Notify backend we read these messages
      if (socket) {
        socket.emit('join-conversation', conversation._id);
        socket.emit('mark-conversation-read', { conversationId: conversation._id });
      }
      await axios.post(`${API_URL}/conversations/${conversation._id}/read`);
      
      // Reset unread locally
      setConversations(prev => 
        prev.map(c => c._id === conversation._id ? { ...c, unreadCount: 0 } : c)
      );

      scrollToBottom();
    } catch (err) {
      console.error('Failed to load thread messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  // 8. Handle input change (triggers socket typing indicator loops)
  const handleInputChange = (e) => {
    setInputText(e.target.value);

    if (socket && activeChat) {
      socket.emit('dm-typing-start', {
        conversationId: activeChat._id,
        username: user?.username
      });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('dm-typing-stop', { conversationId: activeChat._id });
      }, 2000);
    }
  };

  // 9. Send Direct Message to recipient
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChat) return;

    const messageContent = inputText;
    setInputText('');

    if (socket) {
      // Direct emit over websockets for instant real-time routing
      socket.emit('send-private-message', {
        conversationId: activeChat._id,
        content: messageContent
      });
      // Force typing stop indicators immediately
      socket.emit('dm-typing-stop', { conversationId: activeChat._id });
    }
  };

  // Helper: Retrieve the other participant in the conversation
  const getRecipient = (conversation) => {
    if (!conversation || !conversation.participants) return null;
    return conversation.participants.find(p => p._id !== user?.id);
  };

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      backgroundColor: '#0d1117',
      color: '#c9d1d9',
      fontFamily: "'Outfit', 'Inter', sans-serif",
      overflow: 'hidden'
    }}>

      {/* COLUMN 1: LEFT CONVERSATIONS & USERS SIDEBAR */}
      <aside style={{
        width: '320px',
        backgroundColor: '#161b22',
        borderRight: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}>
        
        {/* Sidebar Header: App Title & Network Indicator */}
        <div style={{
          padding: '1.5rem 1.25rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{ fontWeight: 800, fontSize: '1.25rem', color: '#fff', letterSpacing: '-0.025em' }}>
            Sync<span style={{ color: '#7c3aed' }}>Space</span>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))' }}>
            <Radio size={12} style={{ color: connected ? '#10b981' : '#ef4444' }} />
            <span>{connected ? 'CONNECTED' : 'OFFLINE'}</span>
          </div>
        </div>

        {/* Global Search Users Input Panel */}
        <div style={{ padding: '1rem 1.25rem', position: 'relative' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#8b949e' }} />
            <input
              type="text"
              placeholder="Search users to chat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                backgroundColor: 'rgba(0, 0, 0, 0.25)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                padding: '0.5rem 1rem 0.5rem 2.25rem',
                color: '#fff',
                fontSize: '0.85rem',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
            />
          </div>

          {/* Search Dropdown Panel (Overlay) */}
          <AnimatePresence>
            {searchQuery.trim().length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: '1.25rem',
                  right: '1.25rem',
                  backgroundColor: '#1f242c',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '8px',
                  marginTop: '0.5rem',
                  maxHeight: '240px',
                  overflowY: 'auto',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                  zIndex: 50
                }}
              >
                {searching ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '1.5rem', color: '#8b949e' }}>
                    <Loader2 size={18} className="float-animation" />
                  </div>
                ) : searchResults.length === 0 ? (
                  <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.8rem', color: '#8b949e' }}>
                    No matching users found
                  </div>
                ) : (
                  searchResults.map((usr) => (
                    <div
                      key={usr._id}
                      onClick={() => handleSelectUser(usr)}
                      style={{
                        padding: '0.75rem 1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s',
                        borderBottom: '1px solid rgba(255,255,255,0.05)'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(124, 58, 237, 0.1)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '50%',
                          backgroundColor: '#238636',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 600,
                          fontSize: '0.8rem'
                        }}>
                          {usr.username.substring(0, 2).toUpperCase()}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>{usr.username}</span>
                          <span style={{ fontSize: '0.7rem', color: '#8b949e' }}>{usr.email}</span>
                        </div>
                      </div>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: usr.isOnline ? '#10b981' : '#8b949e',
                        boxShadow: usr.isOnline ? '0 0 6px #10b981' : 'none'
                      }} />
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Active Conversations Preview List */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0.5rem 0.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem'
        }}>
          <span style={{
            fontSize: '0.68rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: '#8b949e',
            paddingLeft: '0.5rem',
            marginBottom: '0.5rem'
          }}>
            Direct Messages
          </span>

          {loadingChats ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
              <Loader2 size={24} className="float-animation" />
            </div>
          ) : conversations.filter(chat => getRecipient(chat)?.isOnline).length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', fontSize: '0.8rem', color: '#8b949e' }}>
              No online chats active.<br />Users will appear when they log in.
            </div>
          ) : (
            conversations.filter(chat => getRecipient(chat)?.isOnline).map((chat) => {
              const recipient = getRecipient(chat);
              if (!recipient) return null;
              
              const isSelected = activeChat && activeChat._id === chat._id;
              const hasUnread = chat.unreadCount > 0;

              return (
                <div
                  key={chat._id}
                  onClick={() => handleSelectChat(chat)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    backgroundColor: isSelected ? 'rgba(124, 58, 237, 0.15)' : 'transparent',
                    border: isSelected ? '1px solid rgba(167, 139, 250, 0.25)' : '1px solid transparent',
                    transition: 'all 0.15s'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                    <div style={{ position: 'relative' }}>
                      <div style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        backgroundColor: '#7c3aed',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        border: '1.5px solid rgba(255,255,255,0.05)'
                      }}>
                        {recipient.username.substring(0, 2).toUpperCase()}
                      </div>
                      {/* Active green status bubble inside sidebar list */}
                      <div style={{
                        position: 'absolute',
                        bottom: '1px',
                        right: '1px',
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        backgroundColor: recipient.isOnline ? '#10b981' : '#8b949e',
                        border: '2px solid #161b22',
                        boxShadow: recipient.isOnline ? '0 0 6px #10b981' : 'none'
                      }} />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                      <span style={{
                        fontSize: '0.88rem',
                        fontWeight: hasUnread || isSelected ? 600 : 500,
                        color: isSelected ? '#fff' : (hasUnread ? '#fff' : '#c9d1d9'),
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {recipient.username}
                      </span>
                      <span style={{
                        fontSize: '0.72rem',
                        color: hasUnread ? '#7c3aed' : '#8b949e',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontWeight: hasUnread ? 600 : 400
                      }}>
                        {chat.lastMessage ? chat.lastMessage.content : 'No messages yet'}
                      </span>
                    </div>
                  </div>

                  {hasUnread && (
                    <span style={{
                      backgroundColor: '#7c3aed',
                      color: '#fff',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      borderRadius: '10px',
                      padding: '2px 6px',
                      marginLeft: '0.5rem',
                      minWidth: '18px',
                      textAlign: 'center',
                      boxShadow: '0 0 10px rgba(124, 58, 237, 0.4)'
                    }}>
                      {chat.unreadCount}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Profile Card at the Bottom of Left Sidebar */}
        <div style={{
          padding: '1rem',
          backgroundColor: '#0d1117',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              backgroundColor: '#30363d',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.85rem'
            }}>
              {user?.username?.substring(0, 2).toUpperCase()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '140px', overflow: 'hidden' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.username}
              </span>
              <span style={{ fontSize: '0.65rem', color: '#8b949e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.email}
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            style={{
              background: 'none',
              border: 'none',
              color: '#8b949e',
              cursor: 'pointer',
              padding: '0.375rem',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              transition: 'color 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#ff7b72'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#8b949e'}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* COLUMN 2: CENTER ACTIVE PRIVATE CHAT PANEL */}
      <main style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#0d1117'
      }}>
        
        {activeChat ? (
          <>
            {/* Active Chat Header */}
            <header style={{
              padding: '1.25rem 2rem',
              backgroundColor: '#161b22',
              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              zIndex: 10
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                <div style={{ position: 'relative' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: '#7c3aed',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '1rem'
                  }}>
                    {getRecipient(activeChat)?.username.substring(0, 2).toUpperCase()}
                  </div>
                  <div style={{
                    position: 'absolute',
                    bottom: '1px',
                    right: '1px',
                    width: '11px',
                    height: '11px',
                    borderRadius: '50%',
                    backgroundColor: getRecipient(activeChat)?.isOnline ? '#10b981' : '#8b949e',
                    border: '2px solid #161b22',
                    boxShadow: getRecipient(activeChat)?.isOnline ? '0 0 6px #10b981' : 'none'
                  }} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 700, color: '#fff', fontSize: '1rem' }}>
                    {getRecipient(activeChat)?.username}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: getRecipient(activeChat)?.isOnline ? '#10b981' : '#8b949e', fontWeight: 500 }}>
                    {getRecipient(activeChat)?.isOnline ? 'Active Online' : (getRecipient(activeChat)?.lastSeen ? `Last seen ${new Date(getRecipient(activeChat).lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Offline')}
                  </span>
                </div>
              </div>
            </header>

            {/* DM Messages Thread View */}
            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: '2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              {loadingMessages ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <Loader2 size={32} className="float-animation" />
                </div>
              ) : messages.length === 0 ? (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: '#8b949e',
                  gap: '0.75rem'
                }}>
                  <MessageSquare size={48} style={{ color: 'rgba(255,255,255,0.05)' }} />
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#fff' }}>No history with {getRecipient(activeChat)?.username}</h3>
                  <p style={{ fontSize: '0.78rem', maxWidth: '280px', textAlign: 'center', lineHeight: '1.4' }}>
                    Say hello to start your secure one-to-one encrypted private communication pipeline!
                  </p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isSelf = msg.sender === user?.id || msg.sender?._id === user?.id;
                  
                  return (
                    <div
                      key={msg._id || idx}
                      style={{
                        alignSelf: isSelf ? 'flex-end' : 'flex-start',
                        maxWidth: '65%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isSelf ? 'flex-end' : 'flex-start',
                        gap: '0.25rem'
                      }}
                    >
                      {/* Message bubble */}
                      <div style={{
                        backgroundColor: isSelf ? '#7c3aed' : '#21262d',
                        color: '#fff',
                        padding: '0.75rem 1.15rem',
                        borderRadius: isSelf ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        boxShadow: isSelf ? '0 4px 15px rgba(124, 58, 237, 0.2)' : 'none',
                        fontSize: '0.9rem',
                        lineHeight: '1.45',
                        wordBreak: 'break-word'
                      }}>
                        {msg.content}
                      </div>

                      {/* Message Info (timestamp and double-checks) */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                        fontSize: '0.65rem',
                        color: '#8b949e'
                      }}>
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isSelf && (
                          msg.read ? (
                            <CheckCheck size={13} style={{ color: '#7c3aed' }} />
                          ) : (
                            <Check size={13} style={{ color: '#8b949e' }} />
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Typing Indicators Area */}
            <div style={{
              padding: '0 2.5rem',
              minHeight: '20px',
              fontSize: '0.78rem',
              color: '#7c3aed',
              fontStyle: 'italic',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              {typingUsers[getRecipient(activeChat)?._id] && (
                <>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    <span className="dot-animation" style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#7c3aed', display: 'inline-block' }} />
                    <span className="dot-animation" style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#7c3aed', display: 'inline-block', animationDelay: '0.2s' }} />
                    <span className="dot-animation" style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#7c3aed', display: 'inline-block', animationDelay: '0.4s' }} />
                  </div>
                  <span>{typingUsers[getRecipient(activeChat)._id]} is typing...</span>
                </>
              )}
            </div>

            {/* DM Futuristic Message Input Box */}
            <footer style={{ padding: '0 2rem 2rem 2rem' }}>
              <form onSubmit={handleSendMessage} style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#161b22',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                borderRadius: '12px',
                padding: '0.5rem 0.75rem',
                gap: '0.75rem'
              }}>
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#8b949e',
                    cursor: 'pointer',
                    padding: '0.375rem',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#7c3aed'}
                  onMouseLeave={(e) => e.currentTarget.style.color = '#8b949e'}
                >
                  <Smile size={20} />
                </button>
                <input
                  type="text"
                  placeholder={`Send private message to @${getRecipient(activeChat)?.username}...`}
                  value={inputText}
                  onChange={handleInputChange}
                  style={{
                    flex: 1,
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#fff',
                    fontSize: '0.88rem',
                    outline: 'none'
                  }}
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  style={{
                    backgroundColor: inputText.trim() ? '#7c3aed' : 'rgba(255,255,255,0.03)',
                    color: inputText.trim() ? '#fff' : '#8b949e',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.5rem',
                    cursor: inputText.trim() ? 'pointer' : 'default',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s',
                    boxShadow: inputText.trim() ? '0 0 10px rgba(124, 58, 237, 0.3)' : 'none'
                  }}
                >
                  <Send size={16} />
                </button>
              </form>
            </footer>
          </>
        ) : (
          /* Empty Chat Placeholder Screen */
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4rem',
            textAlign: 'center',
            gap: '1.25rem'
          }}>
            <div style={{
              backgroundColor: 'rgba(124, 58, 237, 0.1)',
              color: '#7c3aed',
              padding: '1.5rem',
              borderRadius: '50%',
              border: '1px solid rgba(124, 58, 237, 0.2)',
              boxShadow: '0 0 30px rgba(124, 58, 237, 0.15)'
            }}>
              <MessageSquare size={48} style={{ animation: 'float 3s infinite ease-in-out' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#fff', letterSpacing: '-0.025em' }}>
                Secure Chat <span className="gradient-text">Studio</span>
              </h2>
              <p style={{ color: '#8b949e', fontSize: '0.85rem', maxWidth: '340px', marginTop: '0.5rem', lineHeight: '1.5' }}>
                Welcome to SyncSpace direct messaging. Open a conversation by typing a handle in the search bar on the left sidebar to connect natively in real time!
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default DashboardPage;
