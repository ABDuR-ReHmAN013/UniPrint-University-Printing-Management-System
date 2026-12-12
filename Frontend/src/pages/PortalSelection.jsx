import {
    GraduationCap,
    ClipboardCheck
} from "lucide-react";
import Logo from "../components/common/Logo";
import { useNavigate } from "react-router-dom";

import PortalCard from "../components/common/PortalCard";
import "./PortalSelection.css";

function PortalSelection() {

    const navigate = useNavigate();

    return (
        <main className="portal-selection">
    <header className="portal-brand">
        <Logo />
    </header>
            <div className="portal-grid">

                <PortalCard
                    title="Student Portal"
                    description="Upload documents, place print orders and track your printing status."
                    icon={GraduationCap}
                    role="student"
                    features={[
                        "Place print orders",
                        "Track active orders",
                        "View order history"
                    ]}
                    onClick={() => navigate("/student/login")}
                />

                <PortalCard
                    title="Operator Portal"
                    description="Manage incoming print requests and handle document collection."
                    icon={ClipboardCheck}
                    role="operator"
                    features={[
                        "Manage print queue",
                        "Update order status",
                        "Verify document pickup"
                    ]}
                    onClick={() => navigate("/operator/login")}
                />

            </div>

        </main>
    );
}

export default PortalSelection;