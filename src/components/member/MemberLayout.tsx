'use client';

import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';


interface MemberLayoutProps {
  children: React.ReactNode;
}

export default function MemberLayout({ children }: MemberLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { gymId } = useParams<{ gymId: string }>();

  return (
    <div className="relative min-h-screen bg-black">
      {/* Sidebar */}
      
      {/* Main Content */}
      <div className={`transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : ''}`}>

        
        {/* Page Content */}
        <main className="px-4 py-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}