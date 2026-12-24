import { GoogleGenAI } from "@google/genai"

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash"

const DEFAULT_FALLBACK_MODELS = [
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite",
]

export function getGeminiModelCandidates(
  primary = GEMINI_MODEL,
  fallbacksEnv = process.env.GEMINI_FALLBACK_MODELS
): string[] {
  const configuredFallbacks = fallbacksEnv
    ? fallbacksEnv
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : DEFAULT_FALLBACK_MODELS

  return Array.from(new Set([primary, ...configuredFallbacks]))
}

export function isRetryableModelError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false
  const status = (error as { status?: unknown }).status
  return status === 503 || status === 429 || status === 404
}

let cachedClient: GoogleGenAI | null = null

export function getGeminiClient(): GoogleGenAI {
  if (cachedClient) return cachedClient

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum diisi di environment server.")
  }

  cachedClient = new GoogleGenAI({ apiKey })
  return cachedClient
}
