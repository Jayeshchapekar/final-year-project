import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { chatApi } from '../../api/chatApi';
import { useAuthStore } from '../../context/useAuthStore';
import ChatPage from '../../pages/chat/ChatPage';

// Mock axiosClient
vi.mock('../../api/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

// Mock chatApi for component tests
vi.mock('../../api/chatApi', () => ({
  chatApi: {
    startDirectConversation: vi.fn(),
    getConversations: vi.fn(),
    getMessages: vi.fn(),
    sendMessage: vi.fn(),
    markAsRead: vi.fn(),
  },
}));

function withRouter(ui, route = '/chat') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/chat" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

function setAuthUser() {
  useAuthStore.setState({
    user: { id: 'user-1', first_name: 'Farmer', last_name: 'Ramesh', roles: [{ role_code: 'FARMER' }] },
    token: 'jwt-test-token',
    isAuthenticated: true,
    isLoading: false,
  });
}

// ── 1. chatApi Structure & Endpoints ──────────────────────────────────────────
describe('chatApi — endpoints and calls', () => {
  let axiosClient;

  beforeEach(async () => {
    const mod = await import('../../api/axiosClient');
    axiosClient = mod.default;
    vi.clearAllMocks();
    axiosClient.get.mockResolvedValue({ items: [] });
    axiosClient.post.mockResolvedValue({});
  });

  it('exports all 5 required chat methods', () => {
    expect(typeof chatApi.startDirectConversation).toBe('function');
    expect(typeof chatApi.getConversations).toBe('function');
    expect(typeof chatApi.getMessages).toBe('function');
    expect(typeof chatApi.sendMessage).toBe('function');
    expect(typeof chatApi.markAsRead).toBe('function');
  });

  it('startDirectConversation calls /api/v1/chat/direct', async () => {
    // Unmock chatApi implementation temporarily to test real chatApi function calls to axiosClient
    const realChatApi = (await vi.importActual('../../api/chatApi')).chatApi;
    await realChatApi.startDirectConversation({ target_user_id: 'user-2', initial_message: 'Hi' });
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/chat/direct', {
      target_user_id: 'user-2',
      initial_message: 'Hi',
    });
  });

  it('getConversations calls /api/v1/chat/conversations', async () => {
    const realChatApi = (await vi.importActual('../../api/chatApi')).chatApi;
    await realChatApi.getConversations({ limit: 50 });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/chat/conversations', expect.any(Object));
  });

  it('getMessages calls /api/v1/chat/conversations/10/messages', async () => {
    const realChatApi = (await vi.importActual('../../api/chatApi')).chatApi;
    await realChatApi.getMessages(10, { limit: 20 });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/chat/conversations/10/messages', expect.any(Object));
  });

  it('sendMessage calls /api/v1/chat/conversations/10/messages', async () => {
    const realChatApi = (await vi.importActual('../../api/chatApi')).chatApi;
    await realChatApi.sendMessage(10, { message_text: 'Hello' });
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/chat/conversations/10/messages', {
      message_text: 'Hello',
    });
  });

  it('markAsRead calls /api/v1/chat/conversations/10/read', async () => {
    const realChatApi = (await vi.importActual('../../api/chatApi')).chatApi;
    await realChatApi.markAsRead(10, 42);
    expect(axiosClient.post).toHaveBeenCalledWith(
      '/api/v1/chat/conversations/10/read',
      null,
      { params: { last_read_message_id: 42 } }
    );
  });
});

// ── 2. ChatPage Component Integration ─────────────────────────────────────────
describe('ChatPage — UI & Interaction', () => {
  const mockConversations = [
    {
      conversation_id: 1,
      conversation_type: 'DIRECT',
      unread_count: 2,
      last_message: { message_text: 'Is tractor available?', sent_at: '2026-08-20T10:00:00Z' },
      participants: [
        { user_id: 'user-1', participant_role: 'MEMBER', user: { id: 'user-1', first_name: 'Farmer', last_name: 'Ramesh' } },
        { user_id: 'user-2', participant_role: 'MEMBER', user: { id: 'user-2', first_name: 'Suresh', last_name: 'Patil', role_code: 'EQUIPMENT_OWNER' } },
      ],
    },
    {
      conversation_id: 2,
      conversation_type: 'DIRECT',
      unread_count: 0,
      last_message: { message_text: 'Seeds shipped today', sent_at: '2026-08-20T11:00:00Z' },
      participants: [
        { user_id: 'user-1', participant_role: 'MEMBER', user: { id: 'user-1', first_name: 'Farmer', last_name: 'Ramesh' } },
        { user_id: 'user-3', participant_role: 'MEMBER', user: { id: 'user-3', first_name: 'Agri', last_name: 'Supplies', role_code: 'SELLER' } },
      ],
    },
  ];

  const mockMessages = [
    {
      message_id: 101,
      conversation_id: 1,
      sender_id: 'user-2',
      message_text: 'Hello Ramesh, yes tractor is available tomorrow.',
      sent_at: '2026-08-20T10:05:00Z',
    },
    {
      message_id: 102,
      conversation_id: 1,
      sender_id: 'user-1',
      message_text: 'Great, what is the daily rental rate?',
      sent_at: '2026-08-20T10:06:00Z',
      read_at: '2026-08-20T10:07:00Z',
    },
  ];

  beforeEach(() => {
    localStorage.clear();
    setAuthUser();
    vi.clearAllMocks();
    chatApi.getConversations.mockResolvedValue({ items: mockConversations });
    chatApi.getMessages.mockResolvedValue({ items: mockMessages });
    chatApi.markAsRead.mockResolvedValue({ success: true });
  });

  it('renders page header with "Direct Messages"', () => {
    withRouter(<ChatPage />);
    expect(screen.getByRole('heading', { name: /Direct Messages/i })).toBeInTheDocument();
  });

  it('renders search conversations input', () => {
    withRouter(<ChatPage />);
    expect(screen.getByPlaceholderText(/Search conversations/i)).toBeInTheDocument();
  });

  it('renders conversations list with recipient names', async () => {
    withRouter(<ChatPage />);
    await waitFor(() => {
      expect(screen.getAllByText(/Suresh Patil/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Agri Supplies/i).length).toBeGreaterThan(0);
    });
  });

  it('shows unread badge count for conversations with unread messages', async () => {
    withRouter(<ChatPage />);
    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument();
    });
  });

  it('renders message history when conversation is selected', async () => {
    withRouter(<ChatPage />);
    await waitFor(() => {
      expect(screen.getByText('Hello Ramesh, yes tractor is available tomorrow.')).toBeInTheDocument();
      expect(screen.getByText('Great, what is the daily rental rate?')).toBeInTheDocument();
    });
  });

  it('renders message input bar and Send button', async () => {
    withRouter(<ChatPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Type your message/i)).toBeInTheDocument();
      expect(screen.getByTitle('Send')).toBeInTheDocument();
    });
  });

  it('filters conversation list when searching', async () => {
    withRouter(<ChatPage />);
    await waitFor(() => {
      expect(screen.getAllByText(/Suresh Patil/i).length).toBeGreaterThan(0);
    });

    const searchInput = screen.getByPlaceholderText(/Search conversations/i);
    fireEvent.change(searchInput, { target: { value: 'Supplies' } });

    // Suresh Patil should no longer appear in the sidebar
    expect(screen.queryByText('Is tractor available?')).not.toBeInTheDocument();
    expect(screen.getByText('Seeds shipped today')).toBeInTheDocument();
  });

  it('shows empty state when no conversations exist', async () => {
    chatApi.getConversations.mockResolvedValue({ items: [] });
    withRouter(<ChatPage />);
    await waitFor(() => {
      expect(screen.getByText(/No conversations yet/i)).toBeInTheDocument();
    });
  });
});
