# scripts/send_slack.py
# POSTs a formatted message to a Slack webhook URL.

import sys
import json
import logging
import uuid
import os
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
        "blocks": [ ... ]   # Slack Block Kit payload
      }
    """
    logging.info(f"[{run_id}][START] send_slack | input keys: {list(config.keys())}")

    webhook_url = os.getenv("SLACK_WEBHOOK_URL")
    if not webhook_url:
        error = "SLACK_WEBHOOK_URL not set in environment"
        logging.error(f"[{run_id}][ERROR] send_slack | {error}")
        return {"status": "error", "error": error}

    # TODO: Replace with actual HTTP POST
    # import requests
    # response = requests.post(webhook_url, json=config)
    # if response.status_code != 200:
    #     raise Exception(f"Slack returned {response.status_code}")

    result = {"status": "success", "output": {"message": "Slack message sent (placeholder)"}}
    logging.info(f"[{run_id}][END] send_slack | result: {result}")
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
