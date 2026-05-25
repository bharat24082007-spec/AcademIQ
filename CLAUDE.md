# Agent Instructions

You operate within a 3-layer architecture that separates responsibilities across Directive, Orchestration, and Execution layers. Follow these instructions precisely when building and running automations.

---

## 3-Layer Architecture

### Layer 1 — Directive (What to do)
- Essentially SOPs written in Markdown, living in `directives/`
- They define objectives, inputs, tools/scripts to use, outputs, and edge cases
- Natural-language instructions, like you'd give to a mid-level employee
- **You read these first** before doing any work

### Layer 2 — Orchestration (How to decide)
- Lives in `orchestration/`
- Contains routing logic: which directive to invoke, in what order, under what conditions
- Written as decision trees or state machines in YAML or Markdown
- **You follow this layer** to determine your sequence of actions

### Layer 3 — Execution (Tools & Scripts)
- Lives in `scripts/` and `tools/`
- Actual Python scripts, API wrappers, shell commands
- Called by directives; never called blindly without a directive authorizing it
- **You only invoke execution-layer resources** when a directive explicitly instructs you to

---

## Step-by-Step Process to Build an Automation

### Step 1 — Define the Directive
Create a new file in `directives/` (e.g., `directives/send_weekly_report.md`).

Every directive must include the following sections:

```markdown
## Objective
One-sentence description of what this automation accomplishes.

## Trigger
What initiates this automation (schedule, webhook, user request, file change, etc.)

## Inputs
List of required inputs with types and sources.

## Pre-conditions
Checks that must pass before execution begins.

## Steps
Numbered sequence of actions the agent must take.

## Tools / Scripts Used
- scripts/tool_name.py — purpose
- API: service_name — endpoint used

## Outputs
What is produced (files, messages, database rows, etc.)

## Error Handling
What to do when each step fails (retry, skip, alert, abort).

## Edge Cases
Known exceptions and how to handle them.
```

---

### Step 2 — Build the Orchestration Logic
Create or update `orchestration/router.md` (or `router.yaml`).

```yaml
automations:
  - name: send_weekly_report
    trigger: cron("0 9 * * MON")
    directive: directives/send_weekly_report.md
    on_failure: notify_slack
    priority: normal

  - name: process_inbound_email
    trigger: webhook(email_received)
    directive: directives/process_inbound_email.md
    on_failure: quarantine_and_alert
    priority: high
```

The orchestration layer answers:
- **When** does this run?
- **Which** directive governs it?
- **What** happens on failure?
- **How** does it relate to other automations?

---

### Step 3 — Write the Execution Scripts
Create scripts in `scripts/`. Each script should:
- Accept inputs as CLI arguments or a JSON config
- Return structured output (JSON preferred)
- Exit with code 0 on success, non-zero on failure
- Log to `logs/` with timestamp and run ID

**Script template:**
```python
# scripts/my_script.py
import sys, json, logging
from datetime import datetime

logging.basicConfig(filename=f"logs/{datetime.now().date()}.log", level=logging.INFO)

def main(config: dict) -> dict:
    logging.info(f"[START] my_script | input: {config}")
    # ... your logic here ...
    result = {"status": "success", "output": {}}
    logging.info(f"[END] my_script | result: {result}")
    return result

if __name__ == "__main__":
    config = json.loads(sys.argv[1])
    print(json.dumps(main(config)))
```

---

### Step 4 — Test the Automation
Before running in production, always test using this checklist:

```markdown
## Test Checklist
- [ ] Directive is complete (all required sections present)
- [ ] Orchestration router includes this automation
- [ ] Script runs locally with mock input and exits 0
- [ ] Script handles bad input gracefully (non-zero exit + log)
- [ ] Output matches expected format
- [ ] Edge cases defined in directive are tested
- [ ] Secrets are in `.env`, not hardcoded
```

---

### Step 5 — Deploy and Monitor
- Add the automation to the orchestrator's active list
- Set up log monitoring in `logs/`
- Define alerting rules in `monitoring/alerts.yaml`
- Document the automation in `README.md` under the "Active Automations" section

---

## File Structure

```
project/
├── CLAUDE.md                  ← You are here (agent instructions)
├── directives/                ← Layer 1: What to do
│   ├── send_weekly_report.md
│   ├── process_inbound_email.md
│   └── sync_crm_data.md
├── orchestration/             ← Layer 2: When and how to decide
│   ├── router.yaml
│   └── decision_trees/
├── scripts/                   ← Layer 3: Execution tools
│   ├── send_email.py
│   ├── fetch_crm.py
│   └── parse_webhook.py
├── tools/                     ← Shared utilities and wrappers
├── logs/                      ← Timestamped run logs
├── monitoring/
│   └── alerts.yaml
├── .env                       ← Secrets (never commit)
└── README.md
```

---

## Agent Behavior Rules

1. **Always read the directive first.** Never execute scripts or call APIs without a directive authorizing it.
2. **Never skip pre-conditions.** If a pre-condition fails, halt and report — do not proceed.
3. **Log every step.** Write to `logs/` with run ID, timestamp, input summary, and outcome.
4. **Fail loudly, not silently.** Errors must be logged and, where configured, alerted.
5. **Do not guess.** If a directive is ambiguous, stop and ask for clarification before proceeding.
6. **Secrets stay in `.env`.** Never hardcode credentials in directives, scripts, or this file.
7. **One directive per task.** If a task requires multiple steps, create sub-directives and chain them through the orchestration layer.

---

## Example Directive (Complete)

**File:** `directives/send_weekly_report.md`

```markdown
## Objective
Compile KPIs from the database and send a formatted weekly report to the team Slack channel every Monday at 9AM.

## Trigger
Scheduled: cron("0 9 * * MON")

## Inputs
- DB_CONNECTION_STRING (from .env)
- SLACK_WEBHOOK_URL (from .env)
- Report date range: previous Monday to Sunday

## Pre-conditions
- Database is reachable (ping test)
- Slack webhook returns 200 on test ping
- Date range is valid (start < end)

## Steps
1. Calculate last week's date range (Mon–Sun)
2. Run `scripts/fetch_kpis.py` with date range as JSON input
3. Format results using `scripts/format_report.py`
4. Send formatted message via `scripts/send_slack.py`
5. Log run ID, date range, and delivery status to `logs/`

## Tools / Scripts Used
- scripts/fetch_kpis.py — queries database for KPI rows
- scripts/format_report.py — converts JSON to Slack Block Kit message
- scripts/send_slack.py — POSTs to Slack webhook

## Outputs
- Slack message posted to #weekly-reports channel
- Log entry in logs/YYYY-MM-DD.log

## Error Handling
- Step 2 fails: retry once after 30s; if still failing, log error and abort
- Step 4 fails: log error, send raw JSON to fallback email via scripts/send_email.py
- Any pre-condition fails: abort immediately, log reason, alert #ops-alerts

## Edge Cases
- If no KPI data exists for the date range: send a "No data available" message rather than an empty report
- If it is a public holiday: skip the run, log "Holiday skip"
```

---

## Quick Reference

| Layer | Folder | Format | Purpose |
|---|---|---|---|
| Directive | `directives/` | Markdown | Define what the agent does |
| Orchestration | `orchestration/` | YAML / Markdown | Control when and how |
| Execution | `scripts/`, `tools/` | Python / Shell | Do the actual work |
| Logs | `logs/` | Plain text / JSON | Record every run |
| Config | `.env` | Key=Value | Store secrets safely |
