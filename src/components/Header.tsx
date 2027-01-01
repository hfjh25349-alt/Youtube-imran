import React, { useState } from 'react';
import {
  Search,
  Sun,
  Moon,
  Plus,
  X,
  ArrowLeft,
  Menu,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Avatar } from './Avatar';
import { UserChannel } from '../types';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  currentUser: UserChannel | null;
  onOpenAuth: () => void;
  onOpenUpload: () => void;
  onGoHome: () => void;
  onGoProfile: () => void;
  onToggleSidebar: () => void;
  isShortsView?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  theme,
  onToggleTheme,
  currentUser,
  onOpenAuth,
  onOpenUpload,
  onGoHome,
  onGoProfile,
  onToggleSidebar,
  isShortsView = false,
}) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 h-14 px-3 md:px-4 flex items-center justify-between gap-3 border-b transition-colors ${
        isShortsView
          ? 'bg-neutral-950/95 border-neutral-800 text-white backdrop-blur-md'
          : 'bg-white/95 dark:bg-[#0F0F0F]/95 border-neutral-200 dark:border-neutral-800/80 backdrop-blur-md'
      }`}
    >
      {mobileSearchOpen ? (
        <div className="flex items-center gap-2 w-full md:hidden">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(false)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close search"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="वीडियो या चैनल खोजें..."
              autoFocus
              className="w-full h-10 pl-4 pr-9 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-neutral-800 dark:hover:text-white"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Left: Menu + Brand */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSidebar}
              className={`hidden md:flex w-10 h-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
                isShortsView
                  ? 'hover:bg-neutral-800 text-white'
                  : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
              }`}
              aria-label="Toggle menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandLogo onClick={onGoHome} />
          </div>

          {/* Center: Desktop Search Bar */}
          <div className="hidden md:flex items-center flex-1 max-w-[580px] mx-4">
            <div className="relative flex w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="वीडियो, शॉर्ट्स या चैनल खोजें..."
                className={`w-full h-10 pl-4 pr-10 rounded-l-full border text-sm focus:outline-none transition-colors ${
                  isShortsView
                    ? 'bg-neutral-900 border-neutral-700 text-white placeholder:text-neutral-400 focus:border-red-500'
                    : 'bg-neutral-50 dark:bg-[#121212] border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:border-red-600'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSearchChange(searchQuery.trim())}
              className={`h-10 px-5 rounded-r-full border border-l-0 flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                isShortsView
                  ? 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
                  : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              className={`md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors ${
                isShortsView
                  ? 'hover:bg-neutral-800 text-white'
                  : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
              }`}
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenUpload}
              className={`hidden sm:flex items-center gap-1.5 h-9 px-3.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isShortsView
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-white'
                  : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>अपलोड</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                isShortsView
                  ? 'hover:bg-neutral-800 text-neutral-200'
                  : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
              }`}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={onGoProfile}
                className="flex items-center gap-2 rounded-full p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 cursor-pointer"
                title={currentUser.name}
                aria-label="Open Channel Profile"
              >
                <Avatar
                  name={currentUser.name}
                  src={currentUser.avatarUrl}
                  color={currentUser.avatarColor}
                  size="sm"
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="h-9 px-3.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                लॉगिन
              </button>
            )}
          </div>
        </>
      )}
    </header>
  );
};
