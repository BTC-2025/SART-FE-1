# SART Support Center (Next.js + TypeScript)

```bash
npm install
cp .env.local.example .env.local   # add ANTHROPIC_API_KEY (optional)
npm run dev                        # http://localhost:3000
```

- `lib/agent.ts`: the AI agent (Claude with tools: lookup_booking, get_driver_details, request_refund, list_tickets, create_ticket). Falls back to built-in rules if no API key.
- `lib/data.ts`: demo bookings and tickets. Replace with your real APIs.
- `app/api/agent/route.ts`: chat endpoint.
- `app/globals.css`: all styling.

Try: "Track my booking", "Call driver", "Request refund for SART-88105", "Raise a ticket", "accident".
