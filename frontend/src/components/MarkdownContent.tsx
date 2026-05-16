import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Props {
  content: string;
}

export default function MarkdownContent({ content }: Props) {
  return (
    <div className="markdown-content">
      <style>{`
        .markdown-content {
          font-family: 'Inter', sans-serif;
          line-height: 1.7;
          color: var(--text-main);
          font-size: 0.9rem;
        }
        .markdown-content h1, .markdown-content h2, .markdown-content h3 {
          font-family: 'Space Grotesk', sans-serif;
          color: var(--white);
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .markdown-content h1 { font-size: 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.5rem; }
        .markdown-content h2 { font-size: 1.1rem; }
        .markdown-content h3 { font-size: 1rem; }
        
        .markdown-content p {
          margin-bottom: 1rem;
          color: var(--text-muted);
        }
        
        .markdown-content ul, .markdown-content ol {
          margin-bottom: 1rem;
          padding-left: 1.25rem;
        }
        
        .markdown-content li {
          margin-bottom: 0.5rem;
          color: var(--text-muted);
        }
        
        .markdown-content li::marker {
          color: #6366f1;
        }
        
        .markdown-content strong {
          color: var(--white);
          font-weight: 600;
        }
        
        .markdown-content blockquote {
          border-left: 3px solid #6366f1;
          padding-left: 1rem;
          margin: 1rem 0;
          font-style: italic;
          color: var(--text-muted);
          background: rgba(99,102,241,0.05);
          padding: 0.75rem 1rem;
          border-radius: 0 8px 8px 0;
        }
        
        .markdown-content hr {
          border: none;
          border-top: 1px solid rgba(255,255,255,0.08);
          margin: 1.5rem 0;
        }

        .markdown-content code {
          background: rgba(255,255,255,0.08);
          padding: 0.2rem 0.4rem;
          border-radius: 4px;
          font-family: 'Fira Code', monospace;
          font-size: 0.85em;
          color: #818cf8;
        }
      `}</style>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
