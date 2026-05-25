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
