import { Printer } from "lucide-react";
import "./Logo.css";

export default function Logo() {
  return (
    <span className="uniprint-logo">
      <span className="logo-icon" aria-hidden="true">
        <Printer size={23} strokeWidth={1.9} />
      </span>
      <span className="logo-text">Uni<span>Print</span></span>
      <span className="logo-tagline">no queue, no chaos</span>
    </span>
  );
}
