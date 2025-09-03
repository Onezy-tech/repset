'use client';

import { useState } from 'react';

export default function PaymentMethods() {
  const [showAddCard, setShowAddCard] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<number | null>(null);
  
  const paymentMethods = [
    {
      id: 1,
      type: 'visa',
      last4: '1234',
      expiry: '12/26',
      isDefault: true,
      name: 'John Doe'
    },
    {
      id: 2,
      type: 'mastercard',
      last4: '5678',
      expiry: '08/25',
      isDefault: false,
      name: 'John Doe'
    }
  ];

  const getCardIcon = (type: string) => {
    switch (type) {
      case 'visa': return 'ri-visa-line';
      case 'mastercard': return 'ri-mastercard-line';
      case 'amex': return 'ri-bank-card-line';
      case 'paypal': return 'ri-paypal-line';
      default: return 'ri-bank-card-line';
    }
  };

  const getCardColor = (type: string) => {
    switch (type) {
      case 'visa': return 'from-blue-600 to-blue-700';
      case 'mastercard': return 'from-red-600 to-red-700';
      case 'amex': return 'from-green-600 to-green-700';
      case 'paypal': return 'from-yellow-600 to-yellow-700';
      default: return 'from-gray-600 to-gray-700';
    }
  };

  return (
    <>
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Payment Methods</h2>
            <p className="text-gray-400">Manage your payment cards</p>
          </div>
          
          <button 
            onClick={() => setShowAddCard(true)}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium transition-colors whitespace-nowrap"
          >
            <i className="ri-add-line"></i>
            Add Card
          </button>
        </div>

        <div className="space-y-4">
          {paymentMethods.map((method) => (
            <div key={method.id} className="relative">
              <div className={`bg-gradient-to-r ${getCardColor(method.type)} rounded-xl p-4 text-white`}>
                <div className="flex items-center justify-between mb-4">
                  <i className={`${getCardIcon(method.type)} text-2xl`}></i>
                  {method.isDefault && (
                    <span className="bg-white/20 px-2 py-1 rounded-full text-xs font-medium">
                      Default
                    </span>
                  )}
                </div>
                
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm">•••• •••• •••• {method.last4}</span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span>{method.name}</span>
                  <span>Expires {method.expiry}</span>
                </div>
              </div>
              
              <div className="absolute top-4 right-4 flex items-center gap-2">
                {!method.isDefault && (
                  <button className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center text-white transition-colors">
                    <i className="ri-star-line text-sm"></i>
                  </button>
                )}
                <button className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center text-white transition-colors">
                  <i className="ri-edit-line text-sm"></i>
                </button>
                <button 
                  onClick={() => setShowDeleteModal(method.id)}
                  className="w-8 h-8 bg-white/20 hover:bg-red-500 rounded-lg flex items-center justify-center text-white transition-colors"
                >
                  <i className="ri-delete-bin-line text-sm"></i>
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-gray-700/30 rounded-xl">
          <div className="flex items-center gap-3 mb-2">
            <i className="ri-shield-check-line text-green-500"></i>
            <p className="font-medium text-white">Secure Payments</p>
          </div>
          <p className="text-sm text-gray-400">Your payment information is encrypted and secure. We never store your full card details.</p>
        </div>
      </div>

      {showAddCard && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Add Payment Method</h3>
              <button 
                onClick={() => setShowAddCard(false)}
                className="text-gray-400 hover:text-white"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>
            
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Card Number</label>
                <input 
                  type="text" 
                  placeholder="1234 5678 9012 3456"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:outline-none"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Expiry Date</label>
                  <input 
                    type="text" 
                    placeholder="MM/YY"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">CVV</label>
                  <input 
                    type="text" 
                    placeholder="123"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Cardholder Name</label>
                <input 
                  type="text" 
                  placeholder="John Doe"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:outline-none"
                />
              </div>
              
              <div className="flex items-center gap-3">
                <input type="checkbox" id="default" className="text-red-500" />
                <label htmlFor="default" className="text-sm text-gray-300">Set as default payment method</label>
              </div>
              
              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowAddCard(false)}
                  className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium transition-colors"
                >
                  Add Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Delete Payment Method</h3>
              <button 
                onClick={() => setShowDeleteModal(null)}
                className="text-gray-400 hover:text-white"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>
            
            <p className="text-gray-400 mb-6">Are you sure you want to delete this payment method? This action cannot be undone.</p>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setShowDeleteModal(null)}
                className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium transition-colors"
              >
                Cancel
              </button>
              <button className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}