const SECRET_PATTERNS: Array<{ name: string; regex: RegExp; replacement: string }> = [
  {
    name: 'Bearer Token',
    regex: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
    replacement: 'Bearer [REDACTED_SECRET]',
  },
  {
    name: 'AWS Access Key',
    regex: /\bAKIA[0-9A-Z]{16}\b/g,
    replacement: '[REDACTED_AWS_KEY]',
  },
  {
    name: 'Database URI Credentials',
    regex: /(mongodb(?:\+srv)?|postgres(?:ql)?|mysql|redis):\/\/([^:\s]+):([^@\s]+)@/gi,
    replacement: '$1://[REDACTED_USER]:[REDACTED_PASSWORD]@',
  },
  {
    name: 'Generic Key/Token Assignment',
    regex: /(api[_-]?key|secret|password|passwd|token|authorization)["']?\s*[:=]\s*["']?([^\s"',;]{6,})/gi,
    replacement: '$1=[REDACTED_SECRET]',
  },
];

/**
 * Redacts common credentials, tokens, and connection-string passwords from log text
 * before persistence or LLM processing.
 */
export function redactSecrets(input: string): string {
  let output = input;
  for (const pattern of SECRET_PATTERNS) {
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output;
}
