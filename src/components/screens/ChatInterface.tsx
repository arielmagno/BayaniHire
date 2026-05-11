import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, MoreVertical, Send, X, AlertTriangle } from 'lucide-react';

interface Message {
  id: string;
  text: string;
  sender: 'me' | 'them';
  timestamp: string;
  read?: boolean;
}

interface ChatInterfaceProps {
  matchName: string;
  matchPhoto: string;
  messages: Message[];
  onSendMessage: (text: string) => void;
  onBack: () => void;
  onViewProfile: () => void;
  onReport: () => void;
  onBlock: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  matchName,
  matchPhoto,
  messages,
  onSendMessage,
  onBack,
  onViewProfile,
  onReport,
  onBlock,
}) => {
  const [inputText, setInputText] = useState('');
  const [showSafetyBanner, setShowSafetyBanner] = useState(true);
  const [showMenu, setShowMenu] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const handleSend = () => {
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText('');
    }
  };
  
  const groupMessagesByDate = (messages: Message[]) => {
    const groups: { [key: string]: Message[] } = {};
    messages.forEach(msg => {
      const date = new Date(msg.timestamp).toLocaleDateString();
      if (!groups[date]) groups[date] = [];
      groups[date].push(msg);
    });
    return groups;
  };
  
  const messageGroups = groupMessagesByDate(messages);
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <div className="bg-white px-4 py-3 shadow-sm flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-full -ml-2"
        >
          <ArrowLeft className="w-6 h-6 text-gray-700" />
        </button>
        
        <button
          onClick={onViewProfile}
          className="flex items-center gap-3 flex-1 min-w-0"
        >
          <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
            <img src={matchPhoto} alt={matchName} className="w-full h-full object-cover" />
          </div>
          <div className="text-left min-w-0">
            <h2 className="font-semibold text-gray-900 truncate">{matchName}</h2>
            <p className="text-xs text-gray-500">Tap to view profile</p>
          </div>
        </button>
        
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <MoreVertical className="w-6 h-6 text-gray-700" />
          </button>
          
          {showMenu && (
            <div className="absolute right-0 top-full mt-2 bg-white rounded-xl shadow-lg py-2 w-48 z-10">
              <button
                onClick={() => { onReport(); setShowMenu(false); }}
                className="w-full px-4 py-2 text-left hover:bg-gray-50 text-gray-700 text-sm"
              >
                Report
              </button>
              <button
                onClick={() => { onBlock(); setShowMenu(false); }}
                className="w-full px-4 py-2 text-left hover:bg-gray-50 text-red-600 text-sm"
              >
                Block
              </button>
            </div>
          )}
        </div>
      </div>
      
      {showSafetyBanner && (
        <div className="bg-yellow-50 px-4 py-3 flex items-start gap-3 border-b border-yellow-100">
          <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-yellow-800 font-medium">
              Meet in public • Share location with friend
            </p>
          </div>
          <button
            onClick={() => setShowSafetyBanner(false)}
            className="p-1 hover:bg-yellow-100 rounded flex-shrink-0"
          >
            <X className="w-4 h-4 text-yellow-700" />
          </button>
        </div>
      )}
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {Object.entries(messageGroups).map(([date, msgs]) => (
          <div key={date}>
            <div className="flex items-center justify-center my-4">
              <span className="px-4 py-1 bg-gray-200 rounded-full text-xs text-gray-600 font-medium">
                {date === new Date().toLocaleDateString() ? 'Today' : date}
              </span>
            </div>
            
            {msgs.map((message) => (
              <div
                key={message.id}
                className={`flex mb-3 ${
                  message.sender === 'me' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                    message.sender === 'me'
                      ? 'bg-[#16A696] text-white rounded-br-md'
                      : 'bg-white text-gray-900 rounded-bl-md shadow-sm'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{message.text}</p>
                  <p
                    className={`text-xs mt-1 ${
                      message.sender === 'me'
                        ? 'text-white/70'
                        : 'text-gray-500'
                    }`}
                  >
                    {new Date(message.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {message.sender === 'me' && message.read && ' • Read'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="bg-white px-4 py-3 border-t border-gray-200">
        <div className="flex items-end gap-3">
          <input
            type="text"
            placeholder="Type a message..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 h-12 px-4 bg-gray-100 rounded-full text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#16A696]"
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim()}
            className="w-12 h-12 bg-[#16A696] hover:bg-[#0E7A6F] disabled:bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0 transition-colors"
          >
            <Send className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};
