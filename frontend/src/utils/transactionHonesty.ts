export interface EscrowDisplayBadge {
  label: string;
  tone: "neutral" | "warning" | "success";
  subtext: string;
}

export function getEscrowHonestyBadge(paymentState: string): EscrowDisplayBadge {
  switch (paymentState) {
    case "settled_by_webhook":
      return {
        label: "Provider settlement recorded",
        tone: "success",
        subtext: "Confirmed by signed payment provider webhook.",
      };
    case "authorized_by_webhook":
      return {
        label: "Escrow Authorized",
        tone: "warning",
        subtext: "Hold authorized by payment provider; awaiting final settlement.",
      };
    case "hold_recorded_pending_provider":
    default:
      return {
        label: "Hold Recorded (Pending Provider)",
        tone: "neutral",
        subtext:
          "Saved in Teyrano ledger only. Funds are not transferred until payment provider confirmation.",
      };
  }
}

export function getInquiryReceiptBadge(emailDelivered: boolean): EscrowDisplayBadge {
  if (emailDelivered) {
    return {
      label: "Saved in Seller Inbox & Email Accepted",
      tone: "success",
      subtext: "SMTP accepted the notification; inbox delivery has not been confirmed.",
    };
  }
  return {
    label: "Saved in Seller Inbox",
    tone: "neutral",
    subtext: "Recorded directly in the seller's Teyrano console inbox.",
  };
}
