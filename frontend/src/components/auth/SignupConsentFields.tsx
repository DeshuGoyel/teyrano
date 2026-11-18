import React from 'react';

export interface SignupConsentState {
  acceptedTerms: boolean;
  acceptedPrivacyNotice: boolean;
  optionalAiMemoryOptIn: boolean;
  optionalMarketingOptIn: boolean;
}

interface SignupConsentFieldsProps {
  value: SignupConsentState;
  onChange: (next: SignupConsentState) => void;
  error?: string | null;
}

export const SignupConsentFields: React.FC<SignupConsentFieldsProps> = ({
  value,
  onChange,
  error,
}) => {
  return (
    <fieldset className="space-y-3 rounded-xl border border-[#D4D0C7] p-3.5 text-xs text-[#1D1F1E]">
      <legend className="px-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#5C615D]">
        Terms &amp; Privacy Consent
      </legend>

      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={value.acceptedTerms}
          onChange={(e) =>
            onChange({ ...value, acceptedTerms: e.target.checked })
          }
          className="mt-0.5 h-4 w-4 rounded border-[#D4D0C7] text-[#0E7A55] focus:ring-2 focus:ring-[#0E7A55]/20"
        />
        <span className="leading-snug text-[#1D1F1E]">
          I agree to the{' '}
          <a
            href="/legal.html"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0E7A55] underline underline-offset-2 hover:text-[#0A6346]"
          >
            Teyrano Terms &amp; Conditions
          </a>{' '}
          (Required).
        </span>
      </label>

      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={value.acceptedPrivacyNotice}
          onChange={(e) =>
            onChange({ ...value, acceptedPrivacyNotice: e.target.checked })
          }
          className="mt-0.5 h-4 w-4 rounded border-[#D4D0C7] text-[#0E7A55] focus:ring-2 focus:ring-[#0E7A55]/20"
        />
        <span className="leading-snug text-[#1D1F1E]">
          I have read the{' '}
          <a
            href="/legal.html"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0E7A55] underline underline-offset-2 hover:text-[#0A6346]"
          >
            Privacy Notice
          </a>{' '}
          explaining how my account, inquiries, and documents are stored and
          processed (Required).
        </span>
      </label>

      <label className="flex items-start gap-2.5 cursor-pointer text-[#4A4F4C]">
        <input
          type="checkbox"
          checked={value.optionalAiMemoryOptIn}
          onChange={(e) =>
            onChange({ ...value, optionalAiMemoryOptIn: e.target.checked })
          }
          className="mt-0.5 h-4 w-4 rounded border-[#D4D0C7] text-[#0E7A55] focus:ring-2 focus:ring-[#0E7A55]/20"
        />
        <span className="leading-snug">
          Optional: Record my interest in personalized AI workspace memory. This
          preference does not enable a provider or change existing memory records.
        </span>
      </label>

      <label className="flex items-start gap-2.5 cursor-pointer text-[#4A4F4C]">
        <input
          type="checkbox"
          checked={value.optionalMarketingOptIn}
          onChange={(e) =>
            onChange({ ...value, optionalMarketingOptIn: e.target.checked })
          }
          className="mt-0.5 h-4 w-4 rounded border-[#D4D0C7] text-[#0E7A55] focus:ring-2 focus:ring-[#0E7A55]/20"
        />
        <span className="leading-snug">
          Optional: Record my interest in product updates and market guides.
          No marketing delivery service is connected yet.
        </span>
      </label>

      {error && (
        <p role="alert" className="pt-1 text-xs font-semibold text-[#8E2A21]">
          {error}
        </p>
      )}
    </fieldset>
  );
};
