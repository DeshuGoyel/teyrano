import logging
from typing import Optional, Dict, Any
import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)


class CommunicationsService:
    """
    Automated WhatsApp and SMS notification dispatcher.
    Supports Twilio Messaging API and Gupshup WhatsApp Enterprise Gateway.
    """

    def __init__(self):
        self.twilio_sid = getattr(settings, "TWILIO_ACCOUNT_SID", "")
        self.twilio_token = getattr(settings, "TWILIO_AUTH_TOKEN", "")
        # The setting is blank by default now; the documented Twilio sandbox
        # number is a *runtime local-dev* fallback only. Production refuses the
        # sandbox sender alongside a real SID at boot (config guard), so this
        # path can never deliver a real customer message on a live deploy.
        self.twilio_whatsapp_from = getattr(settings, "TWILIO_WHATSAPP_NUMBER", "") or "+14155238886"
        self.gupshup_key = getattr(settings, "GUPSHUP_API_KEY", "")
        self.gupshup_app_name = getattr(settings, "GUPSHUP_APP_NAME", "TeyranoAlerts")

    async def send_whatsapp_message(self, to_phone: str, message: str) -> Dict[str, Any]:
        """
        Sends an instant WhatsApp notification to buyer or agent.
        Formats international numbers and falls back to logging if keys not yet supplied.
        """
        clean_phone = to_phone.replace(" ", "").replace("-", "")
        if not clean_phone.startswith("+"):
            clean_phone = f"+91{clean_phone}" # Default to India if no country code

        # Mode A: Twilio WhatsApp
        if self.twilio_sid and self.twilio_token:
            url = f"https://api.twilio.com/2010-04-01/Accounts/{self.twilio_sid}/Messages.json"
            async with httpx.AsyncClient(timeout=10.0) as client:
                try:
                    res = await client.post(
                        url,
                        auth=(self.twilio_sid, self.twilio_token),
                        data={
                            "From": f"whatsapp:{self.twilio_whatsapp_from}",
                            "To": f"whatsapp:{clean_phone}",
                            "Body": message
                        }
                    )
                    res.raise_for_status()
                    return {"success": True, "provider": "twilio", "sid": res.json().get("sid")}
                except Exception as e:
                    logger.error(f"Twilio WhatsApp dispatch failed: {e}")
                    return {"success": False, "error": str(e)}

        # Mode B: Gupshup Enterprise Gateway
        if self.gupshup_key:
            url = "https://api.gupshup.io/wa/api/v1/msg"
            async with httpx.AsyncClient(timeout=10.0) as client:
                try:
                    res = await client.post(
                        url,
                        headers={"apikey": self.gupshup_key},
                        data={
                            "channel": "whatsapp",
                            "source": self.twilio_whatsapp_from,
                            "destination": clean_phone.replace("+", ""),
                            "message": message,
                            "src.name": self.gupshup_app_name
                        }
                    )
                    res.raise_for_status()
                    return {"success": True, "provider": "gupshup", "response": res.json()}
                except Exception as e:
                    logger.error(f"Gupshup WhatsApp dispatch failed: {e}")
                    return {"success": False, "error": str(e)}

        # No provider configured. Nothing left this process, so nothing may be
        # reported as sent: a caller reading success=True would log a delivery that
        # never happened and tell an agent their lead had been notified.
        logger.warning(
            f"WhatsApp message NOT sent to {clean_phone}: no provider configured "
            "(set TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN, or GUPSHUP_API_KEY)."
        )
        return {
            "success": False,
            "delivered": False,
            "provider": "not_configured",
            "to": clean_phone,
            "message": message,
            "error": "No messaging provider is configured; the message was not sent.",
        }

    # =========================================================================
    # High-Priority Event Alert Dispatches
    # =========================================================================
    async def notify_agent_new_lead(self, agent_phone: str, buyer_name: str, city: str, budget: str, score: int):
        text = (
            f"🚀 *New Teyrano Lead Alert*\n\n"
            f"👤 *Buyer:* {buyer_name}\n"
            f"📍 *Target:* {city}\n"
            f"💰 *Budget:* {budget}\n"
        )
        # The CRM stores 0.0 until a real, explainable scorer exists. Sending
        # "AI Score: 0/100" would present an unset field as a judgement.
        if score and score > 0:
            text += f"⚡ *Lead score:* {score}/100\n\n"
        else:
            text += "\n"
        text += "View in CRM: https://teyrano.com/#/pro/leads"
        return await self.send_whatsapp_message(agent_phone, text)

    async def notify_visit_confirmed(self, recipient_phone: str, property_title: str, date: str, time: str, mode: str):
        text = (
            f"🗓️ *Property Visit Confirmed*\n\n"
            f"🏠 *Home:* {property_title}\n"
            f"📅 *Date & Time:* {date} at {time}\n"
            f"🎥 *Mode:* {mode.title()}\n\n"
            f"Track in your journey: https://teyrano.com/#/journey"
        )
        return await self.send_whatsapp_message(recipient_phone, text)

    async def notify_offer_and_escrow_hold(self, agent_phone: str, buyer_name: str, offer_amount: str, deal_id: str):
        text = (
            f"🔒 *Milestone offer & escrow hold recorded*\n\n"
            f"👤 *Buyer:* {buyer_name}\n"
            f"💵 *Offer Amount:* {offer_amount}\n"
            f"🛡️ *Deposit:* 1% token — hold logged, funds not confirmed until the "
            f"escrow partner verifies the deposit\n"
            f"🆔 *Deal ID:* {deal_id}\n\n"
            f"Review deal terms: https://teyrano.com/#/pro/deals"
        )
        return await self.send_whatsapp_message(agent_phone, text)


communications = CommunicationsService()
