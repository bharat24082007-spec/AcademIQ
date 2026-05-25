# scripts/send_email.py
# Sends an email as a fallback delivery mechanism.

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
        "to": "recipient@example.com",
        "subject": "Report Subject",
        "body": "Email body content"
      }
    """
    logging.info(f"[{run_id}][START] send_email | to: {config.get('to', 'unknown')}")

    required_fields = ["to", "subject", "body"]
    missing = [f for f in required_fields if f not in config]
    if missing:
        error = f"Missing required fields: {', '.join(missing)}"
        logging.error(f"[{run_id}][ERROR] send_email | {error}")
        return {"status": "error", "error": error}

    # TODO: Replace with actual email sending (SMTP, SES, etc.)
    # Use SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS from .env

    result = {"status": "success", "output": {"message": f"Email sent to {config['to']} (placeholder)"}}
    logging.info(f"[{run_id}][END] send_email | result: {result}")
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
