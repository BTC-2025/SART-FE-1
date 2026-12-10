"use client";

import { Ticket as TicketIcon, HelpCircle, ChevronRight } from "lucide-react";
import { tickets, faqs } from "@/lib/data";

export default function BottomPanels({ onAsk }: { onAsk: (t: string) => void }) {
  return (
    <div className="bottom">
      <section className="panel" aria-label="My support tickets">
        <header className="panel-head">
          <TicketIcon size={17} /><h2>My Support Tickets</h2>
          <a className="view-all" href="#tickets">View All ›</a>
        </header>
        <table className="tickets">
          <thead><tr><th>#Ticket ID</th><th>Issue</th><th>Status</th><th>Updated On</th></tr></thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id}>
                <td>{t.id}</td>
                <td>{t.issue}</td>
                <td><span className={`status ${t.status.replace(" ", "").toLowerCase()}`}>{t.status}</span></td>
                <td>{t.updated}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel" aria-label="Frequently asked questions">
        <header className="panel-head"><HelpCircle size={17} /><h2>Frequently Asked Questions</h2></header>
        <ul className="faq">
          {faqs.map((q) => (
            <li key={q}><button onClick={() => onAsk(q)}>{q}<ChevronRight size={14} /></button></li>
          ))}
        </ul>
      </section>

      <section className="banner" aria-label="Need more help">
        <h2>Need More Help?</h2>
        <p>Our support team is always here for you!</p>
        <div className="road"><span className="veh car" /><span className="veh bus" /><span className="veh train" /></div>
      </section>
    </div>
  );
}
