const COMMON = { viewBox: '0 0 24 24', 'aria-hidden': true, className: 'ai-mark' } as const;

/** Three crisp monochrome marks for the AI chats Bonsai hands a list to. */
export function AiMark({ name }: { name: 'ChatGPT' | 'Claude' | 'Gemini' }) {
  if (name === 'ChatGPT') {
    return <svg {...COMMON} fill="none" stroke="currentColor" strokeWidth="1.8">
      {[0, 60, 120, 180, 240, 300].map(angle => <rect key={angle} x="9.2" y="3" width="5.6" height="11" rx="2.8" transform={`rotate(${angle} 12 12)`} />)}
    </svg>;
  }
  if (name === 'Claude') {
    return <svg {...COMMON} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle, index) => <line key={angle} x1="12" y1="12" x2="12" y2={index % 2 ? 4.5 : 2.5} transform={`rotate(${angle} 12 12)`} />)}
    </svg>;
  }
  return <svg {...COMMON} fill="currentColor"><path d="M12 1.5C12.6 7.2 16.8 11.4 22.5 12c-5.7.6-9.9 4.8-10.5 10.5C11.4 16.8 7.2 12.6 1.5 12 7.2 11.4 11.4 7.2 12 1.5z" /></svg>;
}

export function AiMarks() {
  return <>{(['ChatGPT', 'Claude', 'Gemini'] as const).map(name => <AiMark key={name} name={name} />)}</>;
}
