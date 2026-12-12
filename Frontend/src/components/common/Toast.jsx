export default function Toast({ message, dismiss }) {
  return (
    <div role="status" className="notice row spread">
      {message}
      <button className="icon" aria-label="Dismiss message" onClick={dismiss}>
        ×
      </button>
    </div>
  );
}
