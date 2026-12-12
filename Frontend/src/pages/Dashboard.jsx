import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Printer, Palette, ArrowRight } from "lucide-react";
import { useAuth } from "../context/session";
import { useResource } from "../hooks/useResource";
import {
  NewOrderLink,
  Stats,
  Feedback,
  Empty,
  Table,
  DocName,
  Status,
  Button,
} from "../components/common/UI";
import { money, date } from "../utils/format";
import Details from "../components/orders/Details";
export default function Dashboard() {
  const { user } = useAuth(),
    state = useResource("/" + user.role + "/dashboard", true),
    [id, set] = useState(null),
    d = state.data,
    student = user.role === "student";
  const { setReady } = useOutletContext();
  useEffect(() => { if (d) setReady(true); }, [d, setReady]);
  if (!d) return <Feedback state={state} />;
  return (
    <div className="stack">
      <Stats values={d.stats} />
      <section className="panel recent-orders">
        <div className="row spread">
          <h2>{student ? "Recent orders" : "Incoming requests"}</h2>
          <Link to={student ? "/student/orders/history" : "/operator/queue"}>
            {student ? "View all orders" : "View queue"}{" "}
            <ArrowRight size={14} />
          </Link>
        </div>
        {!d.recent.length ? (
          student ? (
            <div className="empty">
              <Printer size={32} aria-hidden="true" />
              <h3>No print orders yet</h3>
              <p>Upload a PDF to see the price and place your first order.</p>
              <NewOrderLink />
            </div>
          ) : (
            <Empty>Incoming print requests will appear here.</Empty>
          )
        ) : (
          <Table
            columns={
              student
                ? ["Document", "Date", "Cost", "Status", "Action"]
                : ["Document", "Student", "Pages", "Status", "Action"]
            }
          >
            {d.recent.map((o) => (
              <tr key={o.id}>
                <td>
                  <DocName order={o} />
                </td>
                <td>{student ? date(o.created_at) : o.student_name}</td>
                <td>{student ? money(o.total_amount) : o.printed_pages + (o.printed_pages === 1 ? " page" : " pages")}</td>
                <td>
                  <Status value={o.status} />
                </td>
                <td>
                  <Button kind="plain" onClick={() => set(o.id)}>
                    View details
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </section>
      {!student && (
        <section className="panel">
          <div className="row spread wrap">
            <div>
              <h2>Revenue by day</h2>
              <p>Collected payments over the last 7 days</p>
            </div>
            <div className="row revenue">
              <div>
                <small>Today</small>
                <strong>{money(d.revenue.at(-1).amount)}</strong>
              </div>
              <div>
                <small>Last 7 days</small>
                <strong>
                  {money(d.revenue.reduce((s, x) => s + x.amount, 0))}
                </strong>
              </div>
            </div>
          </div>
          {d.revenue.some((day) => day.amount > 0) ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 180 }}>
                <BarChart data={d.revenue}>
                  <XAxis dataKey="label" tick={{ fill: "var(--muted)", fontSize: 12 }} interval={0} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{ background: "var(--bg)", borderColor: "var(--neutral)" }}
                    itemStyle={{ color: "var(--ink)" }}
                    formatter={(n) => [money(n), "Collected"]}
                    labelFormatter={(_, items) => items?.[0]?.payload.date}
                  />
                  <Bar dataKey="amount" maxBarSize={56} radius={[5, 5, 0, 0]}>
                    {d.revenue.map((x, i) => (
                      <Cell key={x.date} fill={i === d.revenue.length - 1 ? "var(--nav-label)" : "var(--selected)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty>No payments collected in the last 7 days.</Empty>}
        </section>
      )}
      {student && (
        <section className="panel price-panel">
          <h2>Printing prices</h2>
          <div className="prices">
            {d.pricing.rates
              .filter((r) => r.paper_size === "A4")
              .map((r) => (
                <article key={r.printing_mode}>
                  {r.printing_mode === "Colour" ? <Palette /> : <Printer />}
                  <div>
                    <strong>{r.printing_mode}</strong>
                    <small>A4 · per printed page</small>
                  </div>
                  <b>{money(r.price_per_page)}</b>
                </article>
              ))}
          </div>
        </section>
      )}
      {id && <Details id={id} close={() => set(null)} refresh={state.reload} />}
    </div>
  );
}
