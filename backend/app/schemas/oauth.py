from pydantic import BaseModel, ConfigDict, Field


class OAuthProviderStatus(BaseModel):
    model_config = ConfigDict(extra="forbid")

    google_enabled: bool


class GoogleLoginExchangeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str = Field(min_length=32, max_length=128)
