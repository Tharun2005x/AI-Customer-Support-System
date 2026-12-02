
from pydantic import BaseModel, Field, EmailStr, field_validator
from typing import Optional, Literal


def estimate_tokens(text: str) -> int:
    """Approximate token count using 4 characters per token."""
    return max(1, (len(text) + 3) // 4)


class TicketIn(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    order_id: Optional[str] = Field(default=None, max_length=100)
    complaint: str = Field(min_length=10, max_length=30000)

    selected_model: Literal[
        "Auto",
        "Gemini",
        "Groq",
        "OpenAI"
    ] = "Auto"

    max_input_tokens: int = Field(default=8000, ge=100, le=30000)
    max_output_tokens: int = Field(default=1000, ge=100, le=8192)

    @field_validator("customer_name")
    @classmethod
    def validate_customer_name(cls, value):
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Customer name must contain at least 2 characters.")

        return value

    @field_validator("order_id")
    @classmethod
    def validate_order_id(cls, value):
        if value is not None:
            value = value.strip()
            if not value:
                return None

        return value

    @field_validator("complaint")
    @classmethod
    def validate_complaint(cls, value):
        value = value.strip()

        if len(value) < 10:
            raise ValueError("Complaint must contain at least 10 characters.")

        tokens = estimate_tokens(value)

        if tokens > 70:
            raise ValueError(
                f"Complaint exceeds the 70-token limit. "
                f"Current estimated tokens: {tokens}"
            )

        return value


class TicketUpdate(BaseModel):
    status: Literal[
        "Open",
        "In Progress",
        "Resolved",
        "Closed"
    ]


class Analysis(BaseModel):
    category: str = Field(min_length=2)
    priority: Literal["Low", "Medium", "High"]
    sentiment: Literal["Positive", "Neutral", "Negative"]
    summary: str = Field(min_length=2)
    suggested_response: str = Field(min_length=2)
    missing_information: list[str] = Field(default_factory=list)

    @field_validator("category", "summary", "suggested_response")
    @classmethod
    def validate_non_empty_text(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty.")

        return value
