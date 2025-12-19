import { SupportTicket, SimpleSupportStatus, SimpleSupportPriority } from "@/types/simple-support";

export interface SupportSectionProps {
  tickets?: SupportTicket[];
  isLoading?: boolean;
  className?: string;
}

export interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface LiveChatModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface CreateTicketFormData {
  subject: string;
  priority: SimpleSupportPriority;
  description: string;
}

export interface ChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'support';
  timestamp: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

// Mock data for development
export const mockTickets: SupportTicket[] = [
  {
    id: "1",
    ticketNumber: "TKT-001",
    subject: "Unable to check-in at gym",
    description: "I'm having trouble with the QR code scanner",
    status: "OPEN" as SimpleSupportStatus,
    priority: "HIGH" as SimpleSupportPriority,
    createdAt: "2024-01-15T10:30:00Z",
    updatedAt: "2024-01-15T10:30:00Z",
    createdByUserId: "user1",
    gymId: "gym1",
    createdByUser: {
      id: "user1",
      name: "John Doe",
      email: "john.doe@example.com",
      imageUrl: null
    },
    messageCount: 3,
    lastMessageAt: "2024-01-15T14:20:00Z"
  },
  {
    id: "2",
    ticketNumber: "TKT-002",
    subject: "Payment not reflecting in account",
    description: "Made payment yesterday but subscription not updated",
    status: "IN_PROGRESS" as SimpleSupportStatus,
    priority: "MEDIUM" as SimpleSupportPriority,
    createdAt: "2024-01-14T09:15:00Z",
    updatedAt: "2024-01-14T16:45:00Z",
    createdByUserId: "user1",
    gymId: "gym1",
    createdByUser: {
      id: "user1",
      name: "John Doe",
      email: "john.doe@example.com",
      imageUrl: null
    },
    messageCount: 5,
    lastMessageAt: "2024-01-14T16:45:00Z"
  },
  {
    id: "3",
    ticketNumber: "TKT-003",
    subject: "Class booking issue",
    description: "Cannot register for yoga classes",
    status: "RESOLVED" as SimpleSupportStatus,
    priority: "LOW" as SimpleSupportPriority,
    createdAt: "2024-01-12T11:00:00Z",
    updatedAt: "2024-01-13T10:30:00Z",
    createdByUserId: "user1",
    gymId: "gym1",
    createdByUser: {
      id: "user1",
      name: "John Doe",
      email: "john.doe@example.com",
      imageUrl: null
    },
    messageCount: 2,
    lastMessageAt: "2024-01-13T10:30:00Z"
  }
];

export const mockFAQs: FAQItem[] = [
  {
    id: "1",
    question: "How do I check-in at the gym?",
    answer: "You can check-in using the QR code scanner in the app or by tapping the 'Check In' button on your dashboard."
  },
  {
    id: "2",
    question: "How do I cancel my membership?",
    answer: "You can cancel your membership from the subscription section in your dashboard or contact our support team."
  },
  {
    id: "3",
    question: "What should I do if my payment fails?",
    answer: "If your payment fails, you can retry the payment from the payments section or update your payment method."
  },
  {
    id: "4",
    question: "How do I book classes?",
    answer: "You can book classes from the Classes section in your dashboard. Select the class and click 'Register'."
  },
  {
    id: "5",
    question: "Can I freeze my membership?",
    answer: "Yes, you can freeze your membership for up to 30 days. Contact support to request a membership freeze."
  }
];

export const mockChatMessages: ChatMessage[] = [
  {
    id: "1",
    content: "Hello! How can I help you today?",
    sender: "support",
    timestamp: "2024-01-15T10:00:00Z"
  },
  {
    id: "2",
    content: "Hi, I'm having trouble checking in at the gym",
    sender: "user",
    timestamp: "2024-01-15T10:01:00Z"
  },
  {
    id: "3",
    content: "I'd be happy to help you with that. Can you tell me what error message you're seeing?",
    sender: "support",
    timestamp: "2024-01-15T10:02:00Z"
  }
];
