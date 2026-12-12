import { useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";

export default function Toast({ item, dismiss }) {
  const remaining = useRef(6000);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { title, message, icon: Icon = CheckCircle2, tone = "green", action, label } = item;
  useEffect(() => {
    if (!leaving && (hover || focus)) return;
    const started = performance.now();
    const timer = setTimeout(() => {
      if (leaving) dismiss(item.id);
      else setLeaving(true);
    }, leaving ? 180 : remaining.current);
    return () => {
      clearTimeout(timer);
      if (!leaving) remaining.current = Math.max(0, remaining.current - (performance.now() - started));
    };
  }, [hover, focus, leaving, item.id, dismiss]);
  return (
    <article className={"toast" + (leaving ? " leaving" : "")}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)} onBlur={(e) => setFocus(e.currentTarget.contains(e.relatedTarget))}>
      <span className={"event-icon " + tone}><Icon size={18} /></span>
      <div role="status">
        <strong>{title}</strong>
        {message && <p>{message}</p>}
        {action && <button className="textlink" onClick={() => { dismiss(item.id); action(); }}>{label}</button>}
      </div>
      <button className="icon" aria-label="Dismiss message" onClick={() => setLeaving(true)}><X size={16} /></button>
    </article>
  );
}
