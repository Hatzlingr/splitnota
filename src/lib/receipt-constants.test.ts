import test from "node:test"
import assert from "node:assert/strict"
import { detectReceiptMimeType } from "./receipt-constants.ts"

test("detectReceiptMimeType mengenali magic bytes JPEG, PNG, WEBP, dan PDF", () => {
  assert.equal(
    detectReceiptMimeType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00])),
    "image/jpeg"
  )
  assert.equal(
    detectReceiptMimeType(
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    ),
    "image/png"
  )
  assert.equal(
    detectReceiptMimeType(
      new Uint8Array([
        0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
      ])
    ),
    "image/webp"
  )
  assert.equal(
    detectReceiptMimeType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])),
    "application/pdf"
  )
})

test("detectReceiptMimeType menolak file teks palsu dan buffer kosong", () => {
  assert.equal(detectReceiptMimeType(new Uint8Array([])), null)
  assert.equal(
    detectReceiptMimeType(new TextEncoder().encode("<html>not an image</html>")),
    null
  )
})
