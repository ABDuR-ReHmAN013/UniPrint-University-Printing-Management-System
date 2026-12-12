import { ArrowRight, ArrowUpRight } from "lucide-react";
import "./PortalCard.css";

function PortalCard({
    title,
    description,
    icon: Icon,
    role,
    features,
    onClick
}) {
    return (
        <article className={`portal-card ${role}`}>

            <div className="portal-card-header">
                <div className="portal-icon">
                    <Icon size={30} strokeWidth={1.8} />
                </div>

                <ArrowUpRight
                    size={21}
                    className="portal-arrow"
                    aria-hidden="true"
                />
            </div>

            <div className="portal-card-content">
                <h2>{title}</h2>
                <p>{description}</p>
            </div>

            <ul className="portal-features">
                {features.map((feature) => (
                    <li key={feature}>
                        <span className="feature-dot"></span>
                        {feature}
                    </li>
                ))}
            </ul>

            <button
                type="button"
                className="portal-button"
                onClick={onClick}
            >
                <span>Continue as {role}</span>
                <ArrowRight size={21} />
            </button>

        </article>
    );
}

export default PortalCard;