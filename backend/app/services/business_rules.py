
import math


# --------------------------------------------------
# 1. TICKET BUSINESS RULES
# --------------------------------------------------

def validate_ticket_action(data, existing_order_ids):

    if not isinstance(data, dict):
        return False, "Invalid ticket data"

    required_fields = [
        "customer_name",
        "email",
        "complaint"
    ]

    for field in required_fields:

        value = data.get(field)

        if value is None or not str(value).strip():
            return False, f"Required ticket field is missing: {field}"

    # Normalize existing order IDs
    existing_ids = {
        str(order_id).strip().lower()
        for order_id in (existing_order_ids or [])
        if order_id is not None and str(order_id).strip()
    }

    order_id = data.get("order_id")

    if order_id:
        normalized_order_id = str(order_id).strip().lower()

        if normalized_order_id in existing_ids:
            return (
                False,
                "Duplicate order-linked ticket detected; review before creating another"
            )

    return True, "Business rules passed"


# --------------------------------------------------
# 2. REFUND BUSINESS RULES
# --------------------------------------------------

def validate_refund_request(amount, authorized=False, limit=5000):

    # Authorization check
    if authorized is not True:
        return False, "Refund requires authorized human approval"

    # Validate amount type
    if isinstance(amount, bool) or not isinstance(amount, (int, float)):
        return False, "Refund amount must be a valid number"

    # Reject infinity and NaN
    if not math.isfinite(amount):
        return False, "Refund amount must be a finite number"

    # Validate configured limit
    if isinstance(limit, bool) or not isinstance(limit, (int, float)):
        return False, "Invalid refund limit configuration"

    if not math.isfinite(limit) or limit < 0:
        return False, "Invalid refund limit configuration"

    # Check refund amount
    if amount <= 0 or amount > limit:
        return False, (
            f"Refund amount must be greater than 0 "
            f"and cannot exceed {limit}"
        )

    return True, "Refund request may proceed to approval"
