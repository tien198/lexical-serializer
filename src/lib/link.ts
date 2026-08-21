import { formatUrl } from "@lexical/link";

const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "sms:", "tel:"]);
const RELATIVE_LINK_PATTERN = /^[/#.]/;

export function normalizeLinkUrl(value: string) {
  const trimmedValue = value.trim();

  if (trimmedValue === "") {
    return null;
  }

  const normalizedUrl = formatUrl(trimmedValue);

  if (RELATIVE_LINK_PATTERN.test(normalizedUrl)) {
    return normalizedUrl;
  }

  try {
    return ALLOWED_PROTOCOLS.has(new URL(normalizedUrl).protocol)
      ? normalizedUrl
      : null;
  } catch {
    return null;
  }
}

export function validateLinkUrl(value: string) {
  return normalizeLinkUrl(value) !== null;
}
