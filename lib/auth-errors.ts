import { DICT, type Lang } from "./i18n";
import type { Dict } from "./i18n/es";

const BY_CODE: Record<string, keyof Dict["authErrors"]> = {
  invalid_credentials: "credentials",
  user_already_exists: "exists",
  email_exists: "exists",
  email_not_confirmed: "unconfirmed",
  weak_password: "weak",
  email_address_invalid: "badEmail",
  validation_failed: "invalid",
  signup_disabled: "disabled",
  provider_disabled: "providerDisabled",
  oauth_provider_not_supported: "providerDisabled",
  over_email_send_rate_limit: "emailRate",
  over_request_rate_limit: "rate",
};

export function authError(e: { code?: string; message: string }, lang: Lang = "es"): string {
  const t = DICT[lang].authErrors;
  if (e.code && BY_CODE[e.code]) return t[BY_CODE[e.code]];
  if (/provider is not enabled/i.test(e.message)) return t.providerDisabled;
  return /fetch|network/i.test(e.message) ? t.network : t.other;
}
