
import re


ALLOWED_PRIORITY = {"Low", "Medium", "High"}

ALLOWED_SENTIMENT = {
    "Positive",
    "Neutral",
    "Negative"
}

REQUIRED = {
    "category": str,
    "priority": str,
    "sentiment": str,
    "summary": str,
    "suggested_response": str,
    "missing_information": list
}


# --------------------------------------------------
# 1. STRUCTURED AI OUTPUT VALIDATION
# --------------------------------------------------

def validate_analysis(data):

    if not isinstance(data, dict):
        return False, "Output must be a JSON object"

    # Check required fields and data types
    for key, expected_type in REQUIRED.items():

        if key not in data:
            return False, f"Missing required field: {key}"

        if not isinstance(data[key], expected_type):
            return False, f"Invalid data type for field: {key}"

    # Check required text fields
    text_fields = [
        "category",
        "summary",
        "suggested_response"
    ]

    for field in text_fields:

        if not data[field].strip():
            return False, f"Field cannot be empty: {field}"

    # Check allowed priority
    if data["priority"] not in ALLOWED_PRIORITY:
        return False, "Invalid priority value"

    # Check allowed sentiment
    if data["sentiment"] not in ALLOWED_SENTIMENT:
        return False, "Invalid sentiment value"

    # Check missing_information contents
    if not all(
        isinstance(item, str) and item.strip()
        for item in data["missing_information"]
    ):
        return False, "missing_information must contain non-empty strings"

    return True, "Schema validation passed"


# --------------------------------------------------
# 2. INCOMPLETE INPUT DETECTION
# --------------------------------------------------

def detect_incomplete_input(data):

    required_fields = [
        "customer_name",
        "email",
        "complaint"
    ]

    missing_fields = []

    for field in required_fields:

        value = data.get(field)

        if value is None or not str(value).strip():
            missing_fields.append(field)

    return {
        "complete": len(missing_fields) == 0,
        "missing_fields": missing_fields,
        "message": (
            "All required information is available."
            if not missing_fields
            else "Please provide the missing information before proceeding."
        )
    }


# --------------------------------------------------
# 3. CONTRADICTORY INFORMATION DETECTION
# --------------------------------------------------

def detect_contradictions(text):

    text = str(text or "").lower()

    conflicts = []

    patterns = [
        {
            "name": "Delivery status conflict",
            "positive": [
    r"\bmarked as delivered\b",
    r"\bshown as delivered\b",
    r"\bwas delivered\b",
    r"\bhas been delivered\b",
    r"\bdelivered successfully\b",
    r"\btracking shows delivered\b",
    r"\btracking says delivered\b",
    r"\bstatus shows delivered\b"
],
            "negative": [
                r"\bnever received\b",
                r"\bnot received\b",
                r"\bdid not receive\b",
                r"\bhaven't received\b",
                r"\bhasn't received\b",
                r"\bnot delivered\b",
                r"\bwasn't delivered\b"
            ]
        },
        {
            "name": "Refund status conflict",
            "positive": [
                r"\brefund (?:was|has been) processed\b",
                r"\brefund completed\b",
                r"\bamount refunded\b",
                r"\brefund issued\b"
            ],
            "negative": [
                r"\brefund not processed\b",
                r"\brefund hasn't been processed\b",
                r"\brefund was not received\b",
                r"\brefund not received\b",
                r"\brefund is pending\b"
            ]
        },
        {
            "name": "Payment status conflict",
            "positive": [
                r"\bpayment successful\b",
                r"\bpayment completed\b",
                r"\bamount was charged\b",
                r"\bpayment was received\b"
            ],
            "negative": [
                r"\bpayment failed\b",
                r"\bpayment unsuccessful\b",
                r"\bno amount was charged\b",
                r"\bpayment was not received\b"
            ]
        }
    ]

    for pattern in patterns:

        positive_found = any(
            re.search(expression, text)
            for expression in pattern["positive"]
        )

        negative_found = any(
            re.search(expression, text)
            for expression in pattern["negative"]
        )

        if positive_found and negative_found:

            conflicts.append({
                "type": pattern["name"],
                "message": (
                    "Conflicting statements were found. "
                    "Please clarify the correct information."
                )
            })

    return {
        "has_conflict": len(conflicts) > 0,
        "conflicts": conflicts,
        "message": (
            "Contradictory information detected."
            if conflicts
            else "No supported contradiction pattern detected."
        )
    }
