"""
Signup terms and privacy notice acknowledgment; legal review is still required.
Separates mandatory service acceptance from optional AI memory & marketing opt-ins.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, Optional

CURRENT_TERMS_VERSION = "2026-11-16-v1"
CURRENT_PRIVACY_VERSION = "2026-11-16-v1"


class ConsentValidationError(ValueError):
    """Raised when required Terms or Privacy notice acknowledgement is missing."""


def validate_and_record_signup_consent(
    *,
    email: str,
    accepted_terms: bool,
    accepted_privacy_notice: bool,
    terms_version: str = CURRENT_TERMS_VERSION,
    privacy_version: str = CURRENT_PRIVACY_VERSION,
    optional_ai_memory_opt_in: bool = False,
    optional_marketing_opt_in: bool = False,
    locale: str = "en",
    ip_hash: Optional[str] = None,
) -> Dict[str, Any]:
    if not accepted_terms:
        raise ConsentValidationError(
            "You must accept the Teyrano Terms & Conditions to create an account."
        )
    if not accepted_privacy_notice:
        raise ConsentValidationError(
            "You must acknowledge the Teyrano Privacy Notice before signing up."
        )
    if terms_version != CURRENT_TERMS_VERSION or privacy_version != CURRENT_PRIVACY_VERSION:
        raise ConsentValidationError(
            "Please review and accept the latest Terms & Conditions and Privacy Notice."
        )

    return {
        "email": email.strip().lower(),
        "accepted_terms": True,
        "terms_version": terms_version,
        "accepted_privacy_notice": True,
        "privacy_version": privacy_version,
        "optional_ai_memory_opt_in": bool(optional_ai_memory_opt_in),
        "optional_marketing_opt_in": bool(optional_marketing_opt_in),
        "locale": locale,
        "ip_hash": ip_hash,
        "recorded_at": datetime.now(timezone.utc).isoformat(),
    }
