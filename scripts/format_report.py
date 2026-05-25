# scripts/format_report.py
# Converts KPI JSON data into a Slack Block Kit formatted message.

import sys
import json
import logging
import uuid
from datetime import datetime

run_id = str(uuid.uuid4())[:8]
logging.basicConfig(
    filename=f"logs/{datetime.now().date()}.log",
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)


def main(config: dict) -> dict:
    """
    Expected config:
      {
        "date_range": {"start": "YYYY-MM-DD", "end": "YYYY-MM-DD"},
        "metrics": { ... }
      }
    """
    logging.info(f"[{run_id}][START] format_report | input: {config}")

    date_range = config.get("date_range", {})
    metrics = config.get("metrics", {})

    if not metrics:
        # No data — return a "No data" message
        message = {
            "blocks": [
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": f":bar_chart: *Weekly Report ({date_range.get('start', '?')} — {date_range.get('end', '?')})*\n\n_No data available for this period._",
                    },
                }
            ]
        }
    else:
        lines = [
            f":bar_chart: *Weekly Report ({date_range.get('start', '?')} — {date_range.get('end', '?')})*",
            "",
        ]
        for key, value in metrics.items():
            label = key.replace("_", " ").title()
            lines.append(f"• *{label}:* {value}")

        message = {
            "blocks": [
                {
                    "type": "section",
                    "text": {"type": "mrkdwn", "text": "\n".join(lines)},
                }
            ]
        }

    result = {"status": "success", "output": message}
    logging.info(f"[{run_id}][END] format_report | result: {result}")
    return result


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"status": "error", "error": "No config provided"}))
        sys.exit(1)
    try:
        config = json.loads(sys.argv[1])
    except json.JSONDecodeError as e:
        print(json.dumps({"status": "error", "error": f"Invalid JSON: {e}"}))
        sys.exit(1)
    result = main(config)
    print(json.dumps(result))
    sys.exit(0 if result["status"] == "success" else 1)
