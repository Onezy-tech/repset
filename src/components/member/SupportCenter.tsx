'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface SupportCenterProps {
  isLoading?: boolean;
}

export default function SupportCenter({ isLoading = false }: SupportCenterProps) {
  const [activeTab, setActiveTab] = useState<'tickets' | 'faq'>('tickets');

  const supportOptions = [
    {
      id: 'live-chat',
      title: 'Live Chat',
      description: 'Get instant help',
      icon: 'ri-message-3-line',
      color: 'from-blue-600/20 to-blue-700/20 border-blue-500/30',
      iconColor: 'text-blue-400'
    },
    {
      id: 'call-support',
      title: 'Call Support',
      description: '+1 (555) 123-4567',
      icon: 'ri-phone-line',
      color: 'from-green-600/20 to-green-700/20 border-green-500/30',
      iconColor: 'text-green-400'
    },
    {
      id: 'email-us',
      title: 'Email Us',
      description: 'support@repset.com',
      icon: 'ri-mail-line',
      color: 'from-purple-600/20 to-purple-700/20 border-purple-500/30',
      iconColor: 'text-purple-400'
    }
  ];

  const tickets = [
    {
      id: 'TICK-001',
      title: 'Equipment malfunction in weight room',
      description: 'We will send a technician today',
      status: 'OPEN',
      priority: 'HIGH',
      created: '2/5/2024',
      messages: 3
    },
    {
      id: 'TICK-002',
      title: 'Question about membership benefits',
      description: 'Glad we could help!',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      created: '2/1/2024',
      messages: 5
    },
    {
      id: 'TICK-003',
      title: 'Class booking issue',
      description: 'Checking with our system admin',
      status: 'IN PROGRESS',
      priority: 'LOW',
      created: '1/28/2024',
      messages: 2
    }
  ];

  const faqs = [
    {
      id: 'faq-1',
      question: 'How do I cancel my membership?',
      answer: 'You can cancel your membership by contacting our support team or through your account settings.'
    },
    {
      id: 'faq-2',
      question: 'Can I freeze my membership temporarily?',
      answer: 'Yes, you can freeze your membership for up to 3 months per year. Contact support for assistance.'
    },
    {
      id: 'faq-3',
      question: 'How do I book a personal training session?',
      answer: 'Personal training sessions can be booked through the app or by speaking with our front desk staff.'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'RESOLVED':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'IN PROGRESS':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'bg-red-500/20 text-red-400';
      case 'MEDIUM':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'LOW':
        return 'bg-green-500/20 text-green-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const handleSupportOptionClick = (optionId: string) => {
    console.log('Support option clicked:', optionId);
  };

  const handleNewTicket = () => {
    console.log('Opening new ticket modal...');
  };

  const handleTicketClick = (ticketId: string) => {
    console.log('Opening ticket:', ticketId);
  };

  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="h-6 bg-gray-700 rounded w-48 animate-pulse mb-6"></div>
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-800/50 rounded-lg animate-pulse"></div>
          ))}
        </div>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-800/50 rounded-lg animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <i className="ri-customer-service-line text-red-400 text-2xl"></i>
          <div>
            <h2 className="text-xl font-bold text-white">Support Center</h2>
          </div>
        </div>
        
        <button
          onClick={handleNewTicket}
          className="px-3 py-1 bg-red-600 text-white rounded text-sm font-medium hover:bg-red-700 transition-colors"
        >
          <i className="ri-add-line mr-1"></i>
          New Ticket
        </button>
      </div>

      {/* Support Options */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {supportOptions.map((option, index) => (
          <motion.button
            key={option.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => handleSupportOptionClick(option.id)}
            className={`p-4 rounded-lg bg-gradient-to-r ${option.color} border hover:bg-opacity-80 transition-all duration-200 text-left`}
          >
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-10 h-10 bg-gray-800/50 rounded-lg flex items-center justify-center">
                <i className={`${option.icon} ${option.iconColor} text-xl`}></i>
              </div>
              <div>
                <h3 className="text-white font-bold text-sm">{option.title}</h3>
                <p className="text-gray-400 text-xs">{option.description}</p>
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 mb-6 bg-gray-800/50 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('tickets')}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'tickets'
              ? 'bg-red-600 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Recent Tickets
        </button>
        <button
          onClick={() => setActiveTab('faq')}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'faq'
              ? 'bg-red-600 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Frequently Asked Questions
        </button>
      </div>

      {/* Content */}
      {activeTab === 'tickets' ? (
        <div className="space-y-4">
          {tickets.map((ticket, index) => (
            <motion.div
              key={ticket.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => handleTicketClick(ticket.id)}
              className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 hover:bg-gray-800/70 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <h3 className="text-white font-medium">{ticket.title}</h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium border ${getStatusColor(ticket.status)}`}>
                      {ticket.status}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
                      {ticket.priority}
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm">{ticket.description}</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Created: {ticket.created}</span>
                <div className="flex items-center space-x-1">
                  <i className="ri-message-3-line"></i>
                  <span>{ticket.messages} messages</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <h3 className="text-white font-bold text-lg mb-4">Frequently Asked Questions</h3>
          {faqs.map((faq, index) => (
            <motion.div
              key={faq.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-gray-800/50 rounded-lg p-4 border border-gray-700"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-white font-medium">{faq.question}</h4>
                <i className="ri-arrow-right-s-line text-gray-400"></i>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
