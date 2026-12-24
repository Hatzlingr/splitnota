import { GoogleGenAI } from "@google/genai"

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash"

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
