/**
 * ChatInterface (Grab-style)
 * Clean chat UI with quick actions and safety features
 */

import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Phone, Paperclip, Send, CheckCircle2, Wrench } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { cn } from '../../lib/utils';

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
  onSendTip?: () => void;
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
  onSendTip,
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

  // Show action buttons if callbacks are provided
  const showActionButtons = onStartJob || onSendTip;

  return (
    <div className="absolute inset-0 bg-[#F5F2EE] flex flex-col">
      {/* Header */}
      <div
        className="px-3.5 py-3 bg-white border-b border-[#E2DDD8] flex items-center gap-2.5 flex-shrink-0"
        style={{ paddingTop: '52px' }}
      >
        <button onClick={onBack} className="flex items-center justify-center p-1">
          <ArrowLeft size={20} strokeWidth={2} className="text-[#12A898]" />
        </button>

        <button onClick={onViewProfile} className="flex items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-shrink-0">
            <Avatar src={matchPhoto} name={matchName} size={42} />
            {available && (
              <div
                className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border-[2.5px] border-white"
                style={{ background: '#16A057' }}
              />
            )}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <div className="font-brand font-bold text-[16px] text-[#1A1209] truncate">
              {matchName}
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              {available && (
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#16A057' }} />
              )}
              <span
                className="font-body font-semibold text-[11.5px]"
                style={{ color: available ? '#16A057' : '#7A6E63' }}
              >
                {available ? 'Online now' : 'Offline'}
              </span>
            </div>
          </div>
        </button>

        {onTracker && (
          <button
            onClick={onTracker}
            className="flex items-center gap-1.5 bg-[#EBF9F7] border border-[#C4EDE9] rounded-[10px] px-3 py-1.5"
          >
            <Wrench size={13} strokeWidth={2.5} className="text-[#12A898]" />
            <span className="font-body font-bold text-[11.5px] text-[#12A898]">Tracker</span>
          </button>
        )}

        {onCall && (
          <button
            onClick={onCall}
            className="w-[38px] h-[38px] rounded-full bg-[#EBF9F7] border border-[#C4EDE9] flex items-center justify-center"
          >
            <Phone size={16} strokeWidth={2} className="text-[#12A898]" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3.5">
        <div className="font-body text-[11px] text-[#B5AFA8] text-center mb-3.5">Today</div>

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex mb-2 gap-1.5 items-end',
              msg.sender === 'me' ? 'justify-end' : 'justify-start',
            )}
          >
            {msg.sender === 'them' && <Avatar src={matchPhoto} name={matchName} size={26} />}

            <div className="max-w-[74%]">
              <div
                className={cn(
                  'px-3.5 py-2.5 rounded-[18px]',
                  msg.sender === 'me'
                    ? 'bg-[#12A898] text-white rounded-br-[5px]'
                    : 'bg-white text-[#1A1209] border border-[#E2DDD8] rounded-bl-[5px]',
                )}
                style={{
                  boxShadow: msg.sender === 'me' ? 'none' : '0 1px 4px rgba(0,0,0,.05)',
                }}
              >
                <p className="font-body text-[14px] leading-[1.55]">{msg.text}</p>
              </div>

              <div
                className={cn(
                  'font-body text-[10.5px] mt-0.5 flex items-center gap-1',
                  msg.sender === 'me' ? 'justify-end' : 'justify-start',
                )}
                style={{ color: '#B5AFA8' }}
              >
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {msg.sender === 'me' && msg.read && (
                  <CheckCircle2 size={12} strokeWidth={2} className="text-[#6DD4C9]" />
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick replies */}
      <div className="px-3 pb-1.5 flex gap-1.5 overflow-x-auto flex-shrink-0">
        {quickReplies.map((reply) => (
          <button
            key={reply}
            onClick={() => setInputText(reply)}
            className="flex-shrink-0 font-body font-semibold text-[11.5px] bg-[#EBF9F7] border border-[#C4EDE9] text-[#0D8073] rounded-full px-3 py-1.5"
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
          {onSendTip && (
            <button
              onClick={onSendTip}
              className="flex-1 py-2.5 bg-g50 text-wh rounded-xl font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
              Send Tip
            </button>
          )}
        </div>
      )}

      {/* Input */}
      <div className="px-3 py-2 pb-7 bg-white border-t border-[#E2DDD8] flex items-center gap-2 flex-shrink-0">
        <button className="w-9 h-9 rounded-full bg-[#F5F2EE] border border-[#E2DDD8] flex items-center justify-center flex-shrink-0">
          <Paperclip size={16} strokeWidth={2} className="text-[#7A6E63]" />
        </button>

        <input
          type="text"
          placeholder="Type a message…"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="flex-1 px-4 py-2.5 bg-[#F5F2EE] border border-[#E2DDD8] rounded-[24px] font-body text-[14px] text-[#1A1209] outline-none placeholder:text-[#B5AFA8]"
        />

        <button
          onClick={handleSend}
          disabled={!inputText.trim()}
          className="w-[42px] h-[42px] rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 disabled:opacity-50"
          style={{
            background: inputText.trim() ? '#12A898' : '#F5F2EE',
            border: inputText.trim() ? '1px solid #12A898' : '1px solid #E2DDD8',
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
