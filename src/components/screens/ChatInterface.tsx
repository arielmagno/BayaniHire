/**
 * ChatInterface (Grab-style)
 * Clean chat UI with quick actions and safety features
 */

import { ArrowLeft, CheckCircle2, Paperclip, Phone, Send, Wrench } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';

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
  matchSkill?: string;
  messages: Message[];
  available?: boolean;
  verified?: number;
  onSendMessage: (text: string) => void;
  onBack: () => void;
  onViewProfile: () => void;
  onCall?: () => void;
  onTracker?: () => void;
  onStartJob?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  matchName,
  matchPhoto,
  matchSkill = 'Worker',
  messages,
  available = true,
  verified = 0,
  onSendMessage,
  onBack,
  onViewProfile,
  onCall,
  onTracker,
  onStartJob,
}) => {
  const [inputText, setInputText] = useState('');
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

  const quickReplies = ["What's your rate?", 'Are you available?', 'Send location'];

  // Show action buttons if callback is provided
  const showActionButtons = onStartJob;

  return (
    <div className="absolute inset-0 bg-bg flex flex-col">
      {/* Header */}
      <div
        className="px-5 py-4 bg-wh border-b border-line flex items-center gap-3 flex-shrink-0"
        style={{ paddingTop: '52px' }}
      >
        <button
          onClick={onBack}
          className="flex items-center justify-center p-2 hover:bg-d5 rounded-full transition-colors"
        >
          <ArrowLeft size={22} strokeWidth={2.5} className="text-d60" />
        </button>

        <button onClick={onViewProfile} className="flex items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-shrink-0">
            <Avatar src={matchPhoto} name={matchName} size={48} />
            {available && (
              <div className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-pos rounded-full border-2 border-wh" />
            )}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <div className="font-brand font-bold text-lg text-i0 truncate">{matchName}</div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {available && <span className="w-2 h-2 bg-pos rounded-full" />}
              <span
                className={`font-body font-semibold text-sm ${available ? 'text-pos' : 'text-i2'}`}
              >
                {available ? 'Online now' : 'Offline'}
              </span>
            </div>
          </div>
        </button>

        {onTracker && (
          <button
            onClick={onTracker}
            className="flex items-center gap-2 bg-d10 border border-d30 rounded-xl px-3 py-2 hover:bg-d20 transition-colors"
          >
            <Wrench size={16} strokeWidth={2.5} className="text-d60" />
            <span className="font-body font-bold text-sm text-d60">Tracker</span>
          </button>
        )}

        {onCall && (
          <button
            onClick={onCall}
            className="w-11 h-11 rounded-full bg-d10 border border-d30 flex items-center justify-center hover:bg-d20 transition-colors"
          >
            <Phone size={18} strokeWidth={2.5} className="text-d60" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div className="font-body text-sm font-semibold text-i3 text-center mb-6">Today</div>

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex mb-5 gap-2 items-end',
              msg.sender === 'me' ? 'justify-end' : 'justify-start',
            )}
          >
            {msg.sender === 'them' && <Avatar src={matchPhoto} name={matchName} size={32} />}

            <div className="max-w-[74%]">
              <div
                className={cn(
                  'px-4 py-3 rounded-2xl',
                  msg.sender === 'me'
                    ? 'bg-d60 text-wh rounded-br-md'
                    : 'bg-wh text-i0 border border-line rounded-bl-md shadow-sm',
                )}
                style={{
                  boxShadow: msg.sender === 'me' ? 'none' : '0 1px 4px rgba(0,0,0,.05)',
                }}
              >
                <p className="font-body text-base leading-relaxed">{msg.text}</p>
              </div>

              <div
                className={cn(
                  'font-body text-xs font-medium mt-1.5 flex items-center gap-1.5',
                  msg.sender === 'me' ? 'justify-end text-i3' : 'justify-start text-i3',
                )}
              >
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {msg.sender === 'me' && msg.read && (
                  <CheckCircle2 size={14} strokeWidth={2} className="text-d60" />
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick replies */}
      <div className="px-4 pb-3 flex gap-2 overflow-x-auto flex-shrink-0">
        {quickReplies.map((reply) => (
          <button
            key={reply}
            onClick={() => setInputText(reply)}
            className="flex-shrink-0 font-body font-semibold text-sm bg-d10 border border-d30 text-d60 rounded-full px-4 py-2 hover:bg-d20 transition-colors"
          >
            {reply}
          </button>
        ))}
      </div>

      {/* Action Buttons */}
      {showActionButtons && (
        <div className="px-3 pb-2 flex gap-2 flex-shrink-0">
          {onStartJob && (
            <button
              onClick={onStartJob}
              className="flex-1 py-2.5 bg-d60 text-wh rounded-xl font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Start Job
            </button>
          )}
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-3 pb-8 bg-wh border-t border-line flex items-center gap-3 flex-shrink-0">
        <button className="w-10 h-10 rounded-full bg-bg border border-line flex items-center justify-center flex-shrink-0 hover:bg-d5 transition-colors">
          <Paperclip size={18} strokeWidth={2} className="text-i2" />
        </button>

        <input
          type="text"
          placeholder="Type a message…"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="flex-1 px-4 py-3 bg-bg border border-line rounded-3xl font-body text-base text-i0 outline-none focus:border-d60 focus:ring-2 focus:ring-d10 transition-all placeholder:text-i3"
        />

        <button
          onClick={handleSend}
          disabled={!inputText.trim()}
          className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 disabled:opacity-50"
          style={{
            background: inputText.trim() ? '#12A898' : 'transparent',
            border: inputText.trim() ? '2px solid #12A898' : '2px solid #E5E5E5',
          }}
        >
          <Send
            size={17}
            strokeWidth={2}
            className={inputText.trim() ? 'text-white' : 'text-[#7A6E63]'}
          />
        </button>
      </div>
    </div>
  );
};
