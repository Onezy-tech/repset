'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SupportSection() {
  const [showCreateTicket, setShowCreateTicket] = useState(false);
  const [showLiveChat, setShowLiveChat] = useState(false);

  const tickets = [
    {
      id: '1',
      title: 'Equipment malfunction in weight room',
      status: 'OPEN',
      priority: 'HIGH',
      createdAt: '2024-02-05',
      lastMessage: 'We will send a technician today',
      messageCount: 3
    },
    {
      id: '2',
      title: 'Question about membership benefits',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      createdAt: '2024-02-01',
      lastMessage: 'Glad we could help!',
      messageCount: 5
    },
    {
      id: '3',
      title: 'Class booking issue',
      status: 'IN_PROGRESS',
      priority: 'LOW',
      createdAt: '2024-01-28',
      lastMessage: 'Checking with our system admin',
      messageCount: 2
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'text-red-400 bg-red-400/10';
      case 'IN_PROGRESS':
        return 'text-yellow-400 bg-yellow-400/10';
      case 'RESOLVED':
        return 'text-green-400 bg-green-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'text-red-400 bg-red-400/10';
      case 'MEDIUM':
        return 'text-yellow-400 bg-yellow-400/10';
      case 'LOW':
        return 'text-green-400 bg-green-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Support Center</h2>
        <button 
          onClick={() => setShowCreateTicket(true)}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
        >
          <i className="ri-add-line mr-2"></i>
          New Ticket
        </button>
      </div>

      {/* Quick Support Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <button 
          onClick={() => setShowLiveChat(true)}
          className="flex items-center space-x-3 p-4 bg-gradient-to-br from-blue-600/10 to-blue-800/10 border border-blue-600/20 rounded-lg hover:bg-blue-600/20 transition-colors group"
        >
          <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center group-hover:bg-blue-600/30 transition-colors">
            <i className="ri-chat-3-line text-blue-400 text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-white font-medium text-sm">Live Chat</div>
            <div className="text-blue-400 text-xs">Get instant help</div>
          </div>
        </button>

        <button className="flex items-center space-x-3 p-4 bg-gradient-to-br from-green-600/10 to-green-800/10 border border-green-600/20 rounded-lg hover:bg-green-600/20 transition-colors group">
          <div className="w-10 h-10 bg-green-600/20 rounded-lg flex items-center justify-center group-hover:bg-green-600/30 transition-colors">
            <i className="ri-phone-line text-green-400 text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-white font-medium text-sm">Call Support</div>
            <div className="text-green-400 text-xs">+1 (555) 123-4567</div>
          </div>
        </button>

        <button className="flex items-center space-x-3 p-4 bg-gradient-to-br from-purple-600/10 to-purple-800/10 border border-purple-600/20 rounded-lg hover:bg-purple-600/20 transition-colors group">
          <div className="w-10 h-10 bg-purple-600/20 rounded-lg flex items-center justify-center group-hover:bg-purple-600/30 transition-colors">
            <i className="ri-mail-line text-purple-400 text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-white font-medium text-sm">Email Us</div>
            <div className="text-purple-400 text-xs">support@repset.com</div>
          </div>
        </button>
      </div>

      {/* Recent Tickets */}
      <div className="mb-6">
        <h3 className="text-white font-semibold mb-4">Recent Tickets</h3>
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <motion.div
              key={ticket.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-800/30 rounded-lg p-4 hover:bg-gray-800/50 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="text-white font-medium text-sm mb-1">{ticket.title}</h4>
                  <p className="text-gray-400 text-xs">{ticket.lastMessage}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(ticket.status)}`}>
                    {ticket.status.replace('_', ' ')}
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
                    {ticket.priority}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Created: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                <div className="flex items-center space-x-1">
                  <i className="ri-message-line"></i>
                  <span>{ticket.messageCount} messages</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* FAQ Section */}
      <div className="border-t border-gray-800 pt-6">
        <h3 className="text-white font-semibold mb-4">Frequently Asked Questions</h3>
        <div className="space-y-3">
          <div className="bg-gray-800/30 rounded-lg p-3">
            <button className="w-full flex items-center justify-between text-left">
              <span className="text-white text-sm font-medium">How do I cancel my membership?</span>
              <i className="ri-arrow-right-s-line text-gray-400"></i>
            </button>
          </div>
          <div className="bg-gray-800/30 rounded-lg p-3">
            <button className="w-full flex items-center justify-between text-left">
              <span className="text-white text-sm font-medium">Can I freeze my membership temporarily?</span>
              <i className="ri-arrow-right-s-line text-gray-400"></i>
            </button>
          </div>
          <div className="bg-gray-800/30 rounded-lg p-3">
            <button className="w-full flex items-center justify-between text-left">
              <span className="text-white text-sm font-medium">How do I book a personal training session?</span>
              <i className="ri-arrow-right-s-line text-gray-400"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Create Ticket Modal */}
      <AnimatePresence>
        {showCreateTicket && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreateTicket(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-bold text-lg">Create Support Ticket</h3>
                <button
                  onClick={() => setShowCreateTicket(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <i className="ri-close-line text-xl"></i>
                </button>
              </div>

              <form className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Subject</label>
                  <input
                    type="text"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-red-600 focus:outline-none"
                    placeholder="Brief description of your issue"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Priority</label>
                  <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-red-600 focus:outline-none pr-8">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Description</label>
                  <textarea
                    rows={4}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-red-600 focus:outline-none resize-none"
                    placeholder="Please provide detailed information about your issue..."
                    maxLength={500}
                  ></textarea>
                  <div className="text-right text-xs text-gray-500 mt-1">0/500 characters</div>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCreateTicket(false)}
                    className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                  >
                    Create Ticket
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Chat Modal */}
      <AnimatePresence>
        {showLiveChat && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowLiveChat(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-md h-96 flex flex-col"
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-800">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                    <i className="ri-customer-service-line text-white text-sm"></i>
                  </div>
                  <div>
                    <h3 className="text-white font-medium text-sm">Live Support</h3>
                    <div className="flex items-center space-x-1">
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                      <span className="text-green-400 text-xs">Online</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setShowLiveChat(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <i className="ri-close-line text-xl"></i>
                </button>
              </div>

              <div className="flex-1 p-4 overflow-y-auto">
                <div className="space-y-4">
                  <div className="flex items-start space-x-2">
                    <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                      <i className="ri-customer-service-line text-white text-xs"></i>
                    </div>
                    <div className="bg-gray-800 rounded-lg p-3 max-w-xs">
                      <p className="text-white text-sm">Hello! How can I help you today?</p>
                      <span className="text-gray-500 text-xs">Just now</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-gray-800">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Type your message..."
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-600 focus:outline-none"
                  />
                  <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                    <i className="ri-send-plane-line"></i>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}