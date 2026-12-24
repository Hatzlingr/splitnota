import test from "node:test"
import assert from "node:assert/strict"
import { getGeminiModelCandidates, isRetryableModelError } from "./gemini.ts"
import { createRateLimiter } from "./rate-limit.ts"
import { sanitizeReceiptScanResult } from "./receipt-validation.ts"

test("createRateLimiter mengizinkan sampai limit lalu menolak hingga window reset", () => {
  const check = createRateLimiter({ limit: 2, windowMs: 10_000 })

  assert.equal(check("1.2.3.4", 1000).allowed, true)
  assert.equal(check("1.2.3.4", 2000).allowed, true)

  const blocked = check("1.2.3.4", 3000)
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.retryAfterSeconds, 8)

  // IP berbeda tetap diizinkan
  assert.equal(check("5.6.7.8", 3000).allowed, true)

  // Setelah window habis, diizinkan kembali
  assert.equal(check("1.2.3.4", 11_001).allowed, true)
})

test("sanitizeReceiptScanResult membersihkan field negatif, NaN, dan confidence di luar 0..1", () => {
  const sanitized = sanitizeReceiptScanResult({
    is_receipt: true,
    receipt_confidence: 1.5,
    merchant_name: "  Bakmi GM  ",
    items: [
      {
        name: "  Bakmi Spesial  ",
        quantity: -2,
        unit_price: 35000,
        subtotal: "not-a-number",
        confidence: -0.4,
      },
      { name: "   ", quantity: 1, unit_price: 1000, subtotal: 1000 },
    ],
    subtotal: 35000,
    tax: -100,
    service_charge: 2000,
    discount: 0,
    grand_total: 37000,
    notes: ["  Agak buram di baris pajak  ", "", 123],
  })

  assert.ok(sanitized)
  assert.equal(sanitized.receipt_confidence, 1)
  assert.equal(sanitized.merchant_name, "Bakmi GM")
  assert.equal(sanitized.items.length, 1)
  assert.equal(sanitized.items[0].name, "Bakmi Spesial")
  assert.equal(sanitized.items[0].quantity, 1)
  assert.equal(sanitized.items[0].subtotal, 35000)
  assert.equal(sanitized.items[0].confidence, 0)
  assert.equal(sanitized.tax, 0)
  assert.deepEqual(sanitized.notes, ["Agak buram di baris pajak"])
})

test("sanitizeReceiptScanResult mengembalikan null untuk input bukan objek", () => {
  assert.equal(sanitizeReceiptScanResult(null), null)
  assert.equal(sanitizeReceiptScanResult("string"), null)
  assert.equal(sanitizeReceiptScanResult([]), null)
})

test("getGeminiModelCandidates mengurutkan model utama dulu tanpa duplikat", () => {
  assert.deepEqual(
    getGeminiModelCandidates("gemini-3.8-flash", "gemini-3.8-flash, gemini-3-flash-preview"),
    ["gemini-3.8-flash", "gemini-3-flash-preview"]
  )
})

test("isRetryableModelError hanya menandai status 503, 429, dan 404", () => {
  assert.equal(isRetryableModelError({ status: 503 }), true)
  assert.equal(isRetryableModelError({ status: 429 }), true)
  assert.equal(isRetryableModelError({ status: 404 }), true)
  assert.equal(isRetryableModelError({ status: 400 }), false)
  assert.equal(isRetryableModelError(new Error("boom")), false)
})
