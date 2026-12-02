
import os
from dotenv import load_dotenv

load_dotenv()


# --------------------------------------------------
# 1. AI BUDGET CONFIGURATION
# --------------------------------------------------

BUDGET = float(os.getenv("AI_BUDGET_USD", "1.00"))

COST_PER_TOKEN = float(
    os.getenv("AI_COST_PER_TOKEN_USD", "0.000001")
)

if BUDGET <= 0:
    raise ValueError("AI budget must be greater than zero")

if COST_PER_TOKEN < 0:
    raise ValueError("AI cost per token cannot be negative")


# --------------------------------------------------
# 2. TOKEN ESTIMATION
# --------------------------------------------------

def estimate_tokens(text):
    """Approximate token count using 4 characters per token."""

    return max(1, (len(str(text)) + 3) // 4)


# --------------------------------------------------
# 3. APPROXIMATE COST CALCULATION
# --------------------------------------------------

def estimate_cost(text):

    tokens = estimate_tokens(text)

    cost = tokens * COST_PER_TOKEN

    return tokens, cost


# --------------------------------------------------
# 4. INPUT TOKEN LIMIT
# --------------------------------------------------

def within_token_limit(text, max_tokens):

    if max_tokens <= 0:
        return False

    tokens = estimate_tokens(text)

    return tokens <= max_tokens


# --------------------------------------------------
# 5. PROJECT BUDGET MANAGEMENT
# --------------------------------------------------

def within_budget(spent, estimate):

    if spent < 0 or estimate < 0:
        return False

    return spent + estimate <= BUDGET
