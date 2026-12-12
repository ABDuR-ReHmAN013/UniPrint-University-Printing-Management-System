import { Printer } from "lucide-react";
import "./Logo.css";

function Logo() {
    return (
        <div className="uniprint-logo">

            <div className="logo-icon">
                <Printer size={23} strokeWidth={1.9} />
            </div>

            <span className="logo-text">
                Uni<span>Print</span>
            </span>

        </div>
    );
}

export default Logo;