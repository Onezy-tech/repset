"use client";

import Link from "next/link";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";

import logo from "@/assets/Logo_No_Bg.png";
import Image from "next/image";

export default function AdminHeader() {
  const { user } = useUser();

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center space-x-4">
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-8 h-8 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                <Image
                  src={logo}
                  alt="Repset Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span
                className="text-2xl font-bold text-gray-900 group-hover:text-red-600 transition-colors duration-300"
                style={{ fontFamily: "Rajdhani, sans-serif" }}
              >
                REPSET
              </span>
            </Link>
            <span className="text-sm text-gray-500 border-l border-gray-300 pl-4">
              Admin Dashboard
            </span>
          </div>

          {/* Actions + Auth */}
          <div className="flex items-center space-x-4">
            <button className="relative p-2 text-gray-600 hover:text-red-600 transition-colors duration-200">
              <i className="ri-notification-line text-xl"></i>
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-600 rounded-full"></span>
            </button>

            <button className="p-2 text-gray-600 hover:text-red-600 transition-colors duration-200">
              <i className="ri-message-line text-xl"></i>
            </button>

            <SignedIn>
              {/* When signed in, show avatar+menu */}
              <div className="flex items-center space-x-3 pl-4 border-l border-gray-300">
                <div className="flex-1 text-sm">
                  <p className="font-medium text-gray-900">
                    {user?.fullName || "—"}
                  </p>
                  <p className="text-gray-500 text-xs">
                    {user?.primaryEmailAddress?.emailAddress}
                  </p>
                </div>
                <UserButton afterSignOutUrl="/" />
              </div>
            </SignedIn>

            <SignedOut>
              {/* When signed out, show Sign In */}
              <SignInButton mode="modal">
                <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition">
                  Sign In
                </button>
              </SignInButton>
            </SignedOut>
          </div>
        </div>
      </div>
    </header>
  );
}
