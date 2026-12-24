export const ALLOWED_RECEIPT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const

export type AllowedReceiptMimeType = (typeof ALLOWED_RECEIPT_TYPES)[number]

// Safe below Vercel's 4.5 MB serverless body limit including multipart overhead.
export const MAX_RECEIPT_SIZE_MB = 4
export const MAX_RECEIPT_SIZE_BYTES = MAX_RECEIPT_SIZE_MB * 1024 * 1024
export const RECEIPT_ACCEPT_ATTR = ALLOWED_RECEIPT_TYPES.join(",")

export function isAllowedReceiptType(
  type: string
): type is AllowedReceiptMimeType {
  return (ALLOWED_RECEIPT_TYPES as readonly string[]).includes(type)
}

export function detectReceiptMimeType(
  bytes: Uint8Array
): AllowedReceiptMimeType | null {
  if (bytes.length < 5) return null

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg"
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png"
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp"
  }

  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return "application/pdf"
  }

  return null
}
