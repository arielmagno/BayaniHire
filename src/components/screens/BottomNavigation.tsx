import React from 'react';
import { Handshake, MapPin, MessageSquare, User, MoreHorizontal } from 'lucide-react';

type Tab = 'for-you' | 'komunidad' | 'matches' | 'profile' | 'more';

interface BottomNavigationProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  matchesCount?: number;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onTabChange,
  matchesCount = 0,
}) => {
  const tabs = [
    { id: 'for-you' as Tab, label: 'Para Sa Iyo', icon: Handshake },
    { id: 'komunidad' as Tab, label: 'Komunidad', icon: MapPin },
    { id: 'matches' as Tab, label: 'Matches', icon: MessageSquare, badge: matchesCount },
    { id: 'profile' as Tab, label: 'Profile', icon: User },
    { id: 'more' as Tab, label: 'Higit Pa', icon: MoreHorizontal },
  ];
  
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 z-50">
      <div className="flex items-center justify-around h-16 max-w-2xl mx-auto">
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            className={`flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl transition-colors relative ${
              activeTab === id
                ? 'text-[#16A696]'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="relative">
              <Icon
                className={`w-6 h-6 ${
                  activeTab === id ? 'fill-current' : ''
                }`}
              />
              {badge && badge > 0 && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">
                    {badge > 9 ? '9+' : badge}
                  </span>
                </div>
              )}
            </div>
            <span className="text-xs font-medium">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
