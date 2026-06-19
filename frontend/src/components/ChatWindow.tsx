import { useEffect, useRef, Fragment, type ReactNode } from 'react';
import type { ChatMessage } from '../services/api';
import { User, Compass } from 'lucide-react';

interface ChatWindowProps {
  messages: ChatMessage[];
  isLoading: boolean;
}

export function ChatWindow({ messages, isLoading }: ChatWindowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  function parseInline(text: string): ReactNode[] {
    // Matches bold (**bold**) and inline code (`code`)
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={idx}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={idx}>{part.slice(1, -1)}</code>;
      }
      return part;
    });
  }

  function parseMarkdown(text: string): ReactNode {
    // split by code blocks first
    const parts = text.split(/(```[\s\S]*?```)/g);
    
    return (
      <>
        {parts.map((part, idx) => {
          if (part.startsWith('```')) {
            const match = part.match(/```(\w*)\n([\s\S]*?)```/);
            const code = match ? match[2] : part.slice(3, -3);
            return (
              <pre key={idx}>
                <code>{code.trim()}</code>
              </pre>
            );
          }

          const lines = part.split('\n');
          return (
            <Fragment key={idx}>
              {lines.map((line, lIdx) => {
                const trimmed = line.trim();
                
                // Headers
                if (trimmed.startsWith('# ')) {
                  return <h1 key={lIdx}>{parseInline(trimmed.slice(2))}</h1>;
                }
                if (trimmed.startsWith('## ')) {
                  return <h2 key={lIdx}>{parseInline(trimmed.slice(3))}</h2>;
                }
                if (trimmed.startsWith('### ')) {
                  return <h3 key={lIdx}>{parseInline(trimmed.slice(4))}</h3>;
                }

                // Bullet Lists
                if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                  return (
                    <li key={lIdx} style={{ marginLeft: '1.25rem', marginBottom: '0.25rem' }}>
                      {parseInline(trimmed.slice(2))}
                    </li>
                  );
                }

                // Numbered Lists
                const numMatch = trimmed.match(/^(\d+)\.\s(.*)/);
                if (numMatch) {
                  return (
                    <li key={lIdx} style={{ marginLeft: '1.25rem', marginBottom: '0.25rem', listStyleType: 'decimal' }}>
                      {parseInline(numMatch[2])}
                    </li>
                  );
                }

                // Empty Lines
                if (!trimmed) {
                  return <div key={lIdx} style={{ height: '0.5rem' }} />;
                }

                // Standard Paragraph
                return <p key={lIdx} style={{ marginBottom: '0.5rem' }}>{parseInline(line)}</p>;
              })}
            </Fragment>
          );
        })}
      </>
    );
  }

  return (
    <div className="chat-pane">
      {messages.length === 0 ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: 'var(--text-muted)',
          gap: '1rem',
          textAlign: 'center',
          maxWidth: '450px',
          margin: 'auto'
        }}>
          <Compass size={48} style={{ color: 'var(--primary)', opacity: 0.8 }} />
          <h3 style={{ fontWeight: 600, color: 'var(--text-main)' }}>Welcome to Aegis Mentor</h3>
          <p>
            I am here to help you talk through decisions, analyze problems, and work toward your goals. 
            Choose a mentor persona from the sidebar, or speak directly to start our conversation.
          </p>
        </div>
      ) : (
        messages.map((msg, idx) => (
          <div key={idx} className={`message-wrapper ${msg.role === 'user' ? 'user' : 'model'}`}>
            <div className="avatar">
              {msg.role === 'user' ? <User size={16} /> : <Compass size={16} />}
            </div>
            <div className="message-bubble">
              {parseMarkdown(msg.content)}
            </div>
          </div>
        ))
      )}

      {isLoading && (
        <div className="message-wrapper model">
          <div className="avatar">
            <Compass size={16} />
          </div>
          <div className="message-bubble" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Thinking</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--primary)', animation: 'soundWave 0.6s infinite alternate' }}></div>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--primary)', animation: 'soundWave 0.6s infinite alternate', animationDelay: '0.2s' }}></div>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--primary)', animation: 'soundWave 0.6s infinite alternate', animationDelay: '0.4s' }}></div>
            </div>
          </div>
        </div>
      )}

      <div ref={scrollRef} />
    </div>
  );
}
