import { useLocation } from "react-router-dom";
import { useResource } from "../../hooks/useResource";
import { Feedback, Empty } from "../../components/common/UI";
import OrderCard from "../../components/orders/OrderCard";
export default function Track() {
  const state = useResource("/orders/active", true),
    highlight = useLocation().state?.highlight;
  return (
    <div className="stack">
      <Feedback state={state} />
      {state.data?.length === 0 && (
        <Empty>No active orders. New print orders will appear here.</Empty>
      )}
      {state.data?.map((order) => (
        <OrderCard key={order.id} order={order} highlight={highlight} />
      ))}
    </div>
  );
}
