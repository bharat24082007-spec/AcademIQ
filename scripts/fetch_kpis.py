# scripts/fetch_kpis.py
# Queries database for KPI rows within a given date range.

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
        "start_date": "YYYY-MM-DD",
        "end_date": "YYYY-MM-DD"
      }
    """
    logging.info(f"[{run_id}][START] fetch_kpis | input: {config}")

    start_date = config.get("start_date")
    end_date = config.get("end_date")

    if not start_date or not end_date:
        error = "Missing required fields: start_date, end_date"
        logging.error(f"[{run_id}][ERROR] fetch_kpis | {error}")
        return {"status": "error", "error": error}

    if start_date >= end_date:
        error = f"Invalid date range: {start_date} >= {end_date}"
        logging.error(f"[{run_id}][ERROR] fetch_kpis | {error}")
        return {"status": "error", "error": error}

    # TODO: Replace with actual database query
    # Example: Connect using DB_CONNECTION_STRING from .env
    kpis = {
        "date_range": {"start": start_date, "end": end_date},
        "metrics": {
            "total_revenue": 0,
            "new_users": 0,
            "active_users": 0,
            "churn_rate": 0.0,
        },
    }

    result = {"status": "success", "output": kpis}
    logging.info(f"[{run_id}][END] fetch_kpis | result: {result}")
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
