# Intercom

## What this source contains

- **Conversations.** A customer's report in their own words, support replies, tags, assignment, and timestamps
- **Contacts and companies.** Which account and plan a customer is on
- **Help center articles.** What support already tells customers, including workarounds
- **Tickets** support escalated from conversations

At Airgoods, Intercom holds customer support conversations and the help center. It answers what a customer reported, the support history, which account and plan they're on, and which articles already cover the question. The context-sources map marks it Other, so it gets its own investigator when customer reports bear on the question. The strongest "why" evidence here is a customer report that predates a fix and names the behavior the target changed.

## How to search it

Use the Intercom MCP. **Tool names are unverified.** Intercom was not connected in the session that wrote this guide, so list the server's tools first and use the names it reports. Map what you find onto these steps:

1. **Search conversations** for the feature name, error text, or screen the target touches, in a window before the target's ship date.
2. **Read each matching conversation** in full, including support's internal notes and tags.
3. **Check the account** for a matching conversation: plan, company, and whether other contacts at that company reported the same thing.
4. **Search the help center** for articles describing the behavior or a workaround the target later removed.
5. **Follow links out.** Conversations often link a Linear issue or a Slack thread. Pass those IDs back to the synthesizer.

## What good evidence looks like here

- A conversation before the target PR describing the exact behavior the target changes
- Several customers reporting the same problem, showing the scale behind a fix
- A help article describing a workaround that the target made unnecessary
- A conversation tagged or linked to the Linear issue the target PR closes

## Common pitfalls

- **One loud report.** A single conversation shows that a problem happened, not how common it was. Say how many reports you found.
- **Support's reading.** Tags and notes are support's interpretation. Prefer the customer's description for what happened.
- **Timing.** A report after the ship date can't have motivated the change. It may show a regression instead.

## Safety

Read only. Never reply to, tag, assign, close, or create conversations, contacts, or articles. Summarize conversations instead of copying them. Quote at most a short phrase that carries the motivation, with names, emails, and account details removed. Follow the [Safety](../../../estack/references/projects/airgoods-context-sources.md#safety) rules in the Airgoods context-sources map.

## What to return

For each relevant finding:
- Conversation or article ID, date, and link
- A summary of the report, plus any short quoted phrase with personal details removed
- The customer's plan or segment, without naming the person
- Count of matching reports in the window searched
- Linked Linear issues or Slack threads
