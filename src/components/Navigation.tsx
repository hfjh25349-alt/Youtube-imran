import React from 'react';
import {
  Home,
  Film,
  Plus,
  Users,
  User,
  Wallet,
  PlaySquare,
} from 'lucide-react';
import { AppView, UserChannel } from '../types';
import { Avatar } from './Avatar';

interface DesktopSidebarProps {
  activeView: AppView;
  expanded: boolean;
  onNavigate: (view: AppView) => void;
  onOpenUpload: () => void;
  onOpenStudioTab: (tab: 'overview' | 'earn') => void;
  subscribedChannels: UserChannel[];
  onOpenChannel: (channelId: string) => void;
  isShortsView?: boolean;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeView,
  expanded,
  onNavigate,
  onOpenUpload,
  onOpenStudioTab,
  subscribedChannels,
  onOpenChannel,
  isShortsView = false,
}) => {
  const navItems: {
    id: AppView;
    label: string;
    icon: React.FC<{ className?: string }>;
    action: () => void;
  }[] = [
    { id: 'home', label: 'होम (Home)', icon: Home, action: () => onNavigate('home') },
    { id: 'shorts', label: 'शॉर्ट्स (Shorts)', icon: Film, action: () => onNavigate('shorts') },
    {
      id: 'subscriptions',
      label: 'सब्सक्रिप्शन',
      icon: Users,
      action: () => onNavigate('subscriptions'),
    },
    {
      id: 'profile',
      label: 'मेरा चैनल',
      icon: PlaySquare,
      action: () => onOpenStudioTab('overview'),
    },
  ];

  const baseBg = isShortsView
    ? 'bg-neutral-950 border-neutral-800 text-neutral-200'
    : 'bg-white dark:bg-[#0F0F0F] border-neutral-200 dark:border-neutral-800/80 text-neutral-800 dark:text-neutral-200';

  return (
    <aside
      className={`hidden md:flex flex-col shrink-0 border-r sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto transition-all duration-200 ${baseBg} ${
        expanded ? 'w-56 px-2.5 py-3' : 'w-[76px] px-1.5 py-3 items-center'
      }`}
    >
      <nav className="flex flex-col gap-1 w-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className={`flex items-center rounded-xl transition-colors cursor-pointer ${
                expanded
                  ? 'gap-3.5 px-3 py-2.5 text-sm w-full'
                  : 'flex-col justify-center gap-1 py-2.5 px-1 text-[10px] w-full'
              } ${
                active
                  ? isShortsView
                    ? 'bg-neutral-800 text-white font-semibold'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-950 dark:text-white font-semibold'
                  : isShortsView
                  ? 'text-neutral-400 hover:bg-neutral-900 hover:text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="truncate">{expanded ? item.label : item.label.split(' ')[0]}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenUpload}
          className={`flex items-center rounded-xl transition-colors cursor-pointer ${
            expanded
              ? 'gap-3.5 px-3 py-2.5 text-sm w-full'
              : 'flex-col justify-center gap-1 py-2.5 px-1 text-[10px] w-full'
          } ${
            isShortsView
              ? 'text-neutral-300 hover:bg-neutral-900'
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
          }`}
        >
          <Plus className="w-5 h-5 shrink-0 text-red-600" />
          <span className="truncate">{expanded ? 'अपलोड (+)' : 'अपलोड'}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenStudioTab('earn')}
          className={`flex items-center rounded-xl transition-colors cursor-pointer ${
            expanded
              ? 'gap-3.5 px-3 py-2.5 text-sm w-full'
              : 'flex-col justify-center gap-1 py-2.5 px-1 text-[10px] w-full'
          } ${
            isShortsView
              ? 'text-neutral-300 hover:bg-neutral-900'
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
          }`}
        >
          <Wallet className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-500" />
          <span className="truncate">{expanded ? 'कमाई (Earn)' : 'कमाई'}</span>
        </button>
      </nav>

      {expanded && subscribedChannels.length > 0 && (
        <div
          className={`mt-5 pt-4 border-t w-full ${
            isShortsView ? 'border-neutral-800' : 'border-neutral-200 dark:border-neutral-800'
          }`}
        >
          <p className="px-3 mb-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            सब्सक्राइब किए गए चैनल
          </p>
          <div className="flex flex-col gap-0.5">
            {subscribedChannels.slice(0, 6).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenChannel(ch.id)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                  isShortsView
                    ? 'hover:bg-neutral-900 text-neutral-300'
                    : 'hover:bg-neutral-100 dark:hover:bg-neutral-800/70 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                <Avatar name={ch.name} src={ch.avatarUrl} color={ch.avatarColor} size="xs" />
                <span className="truncate">{ch.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {expanded && (
        <div
          className={`mt-auto pt-4 px-3 text-[11px] leading-relaxed ${
            isShortsView ? 'text-neutral-500' : 'text-neutral-500 dark:text-neutral-500'
          }`}
        >
          <p className="font-semibold text-neutral-600 dark:text-neutral-400">YouTube Imran</p>
          <p>500 सब्सक्राइबर्स + 2,000 घंटे = मोनेटाइजेशन</p>
        </div>
      )}
    </aside>
  );
};

interface MobileBottomNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenUpload: () => void;
  isShortsView?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  onNavigate,
  onOpenUpload,
  isShortsView = false,
}) => {
  return (
    <nav
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 items-center border-t pb-safe backdrop-blur-md ${
        isShortsView
          ? 'bg-neutral-950/95 border-neutral-800 text-neutral-300'
          : 'bg-white/95 dark:bg-[#0F0F0F]/95 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
      }`}
      aria-label="Primary mobile navigation"
    >
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          activeView === 'home'
            ? isShortsView
              ? 'text-white'
              : 'text-neutral-950 dark:text-white'
            : ''
        }`}
      >
        <Home className={`w-5 h-5 ${activeView === 'home' ? 'text-red-600' : ''}`} />
        <span>होम</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('shorts')}
        className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          activeView === 'shorts' ? 'text-white' : ''
        }`}
      >
        <Film className={`w-5 h-5 ${activeView === 'shorts' ? 'text-red-600' : ''}`} />
        <span>शॉर्ट्स</span>
      </button>

      <button
        type="button"
        onClick={onOpenUpload}
        className="min-h-[54px] flex items-center justify-center"
        aria-label="Upload video or Short"
      >
        <span className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-sm active:scale-95 transition-transform">
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('subscriptions')}
        className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          activeView === 'subscriptions'
            ? isShortsView
              ? 'text-white'
              : 'text-neutral-950 dark:text-white'
            : ''
        }`}
      >
        <Users className={`w-5 h-5 ${activeView === 'subscriptions' ? 'text-red-600' : ''}`} />
        <span>सब्सक्रिप्शन</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('profile')}
        className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          activeView === 'profile'
            ? isShortsView
              ? 'text-white'
              : 'text-neutral-950 dark:text-white'
            : ''
        }`}
      >
        <User className={`w-5 h-5 ${activeView === 'profile' ? 'text-red-600' : ''}`} />
        <span>प्रोफ़ाइल</span>
      </button>
    </nav>
  );
};
