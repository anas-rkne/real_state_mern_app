import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private userId: string | null = null;
  private joinedConversations: Set<string> = new Set();
  private listeners: Map<string, Set<(...args: any[]) => void>> = new Map();
  private reconnectHandlers: Set<() => void> = new Set();

  connect(token: string, userId?: string) {
    if (this.socket?.connected && this.token === token && this.userId === userId) {
      return;
    }

    if (this.socket?.connected && (this.token !== token || this.userId !== userId)) {
      this.disconnect();
    }

    if (this.socket?.connected) return;

    this.token = token;
    this.userId = userId || null;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
    this.socket = io(socketUrl, {
      auth: { token },
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    this.socket.on('connect', () => {
      if (this.userId) {
        this.socket?.emit('join_user', this.userId);
      }
      this.joinedConversations.forEach(convId => {
        this.socket?.emit('join_conversation', { conversationId: convId });
      });
      this.reconnectHandlers.forEach(h => h());
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.token = null;
    this.userId = null;
    this.joinedConversations.clear();
    this.listeners.clear();
    this.reconnectHandlers.clear();
  }

  on(event: string, handler: (...args: any[]) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    this.socket?.on(event, handler);
    return () => this.off(event, handler);
  }

  off(event: string, handler: (...args: any[]) => void) {
    this.listeners.get(event)?.delete(handler);
    this.socket?.off(event, handler);
  }

  emit(event: string, data?: any) {
    this.socket?.emit(event, data);
  }

  joinConversation(conversationId: string) {
    this.joinedConversations.add(conversationId);
    this.socket?.emit('join_conversation', { conversationId });
  }

  leaveConversation(conversationId: string) {
    this.joinedConversations.delete(conversationId);
    this.socket?.emit('leave_conversation', { conversationId });
  }

  onReconnect(handler: () => void) {
    this.reconnectHandlers.add(handler);
    return () => this.reconnectHandlers.delete(handler);
  }

  get isConnected() {
    return this.socket?.connected ?? false;
  }
}

export const socketService = new SocketService();
export default socketService;
