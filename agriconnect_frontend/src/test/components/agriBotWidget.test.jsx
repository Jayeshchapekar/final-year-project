import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import AgriBotWidget from '../../components/chatbot/AgriBotWidget';
import { chatbotApi } from '../../api/chatbotApi';

vi.mock('../../api/chatbotApi', () => ({
  chatbotApi: {
    sendMessage: vi.fn(),
    resetSession: vi.fn(),
    getSuggestions: vi.fn(),
  },
}));

describe('AgriBotWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the floating launcher button initially', () => {
    render(
      <MemoryRouter>
        <AgriBotWidget />
      </MemoryRouter>
    );
    expect(screen.getByLabelText('Open AgriBot Assistant')).toBeInTheDocument();
    expect(screen.getByText('AgriBot AI')).toBeInTheDocument();
  });

  it('opens chat window when launcher button is clicked', () => {
    render(
      <MemoryRouter>
        <AgriBotWidget />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText('Open AgriBot Assistant'));
    expect(screen.getByText('Online • Smart Farm Assistant')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Poochhein/i)).toBeInTheDocument();
  });

  it('sends a message and displays bot reply', async () => {
    chatbotApi.sendMessage.mockResolvedValueOnce({
      reply: 'Haan, Tractor available hai.',
      intent: 'check_availability',
      confidence: 0.95,
      slots: { equipment: 'tractor', service: null, date: null },
    });

    render(
      <MemoryRouter>
        <AgriBotWidget />
      </MemoryRouter>
    );

    // Open chat
    fireEvent.click(screen.getByLabelText('Open AgriBot Assistant'));

    const input = screen.getByPlaceholderText(/Poochhein/i);
    fireEvent.change(input, { target: { value: 'Tractor available hai kya?' } });

    const submitBtn = screen.getByTitle('Send message');
    fireEvent.click(submitBtn);

    expect(screen.getAllByText('Tractor available hai kya?').length).toBeGreaterThanOrEqual(1);

    await waitFor(() => {
      expect(screen.getByText('Haan, Tractor available hai.')).toBeInTheDocument();
    });
  });

  it('closes chat window when close button is clicked', () => {
    render(
      <MemoryRouter>
        <AgriBotWidget />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText('Open AgriBot Assistant'));
    expect(screen.getByTitle('Close chat')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Close chat'));
    expect(screen.queryByTitle('Close chat')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Open AgriBot Assistant')).toBeInTheDocument();
  });
});
