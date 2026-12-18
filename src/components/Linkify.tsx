/** Plain text with any http(s) links made clickable (announcement bodies are plain text). */
const URL_RE = /(https?:\/\/[^\s]+)/g;

export default function Linkify({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_RE).map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="break-all font-medium text-plum underline underline-offset-4">
            {part.replace(/^https?:\/\/(www\.)?/, '')}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}
