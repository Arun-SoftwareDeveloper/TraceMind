# TraceMind FAQ

**Q: Can I use TraceMind without an OpenAI or Gemini key?**  
Yes. TraceMind defaults to its Deterministic Rule-Assisted Fallback and also supports local Ollama models.

**Q: Does TraceMind execute uploaded log files?**  
Never. Logs are parsed line-by-line as untrusted text, secrets are redacted, and AI prompts wrap logs in `<UNTRUSTED_LOG_DATA>` delimiters.

**Q: What happens when logs don't contain enough error evidence?**  
The Root Cause Agent outputs `INCONCLUSIVE` and explains what telemetry is missing rather than fabricating a root cause.
