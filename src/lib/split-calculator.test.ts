import test from "node:test"
import assert from "node:assert/strict"
import {
  calculateSplitResults,
  formatSplitResultText,
  splitItemEqually,
  validateReceiptForConfirm,
  validateSplitAssignments,
} from "./split-calculator.ts"
import type { ConfirmedReceipt } from "../types/receipt.ts"

const sampleReceipt: ConfirmedReceipt = {
  merchant_name: "Warung Kopi Nusantara",
  items: [
    { name: "Nasi Goreng", quantity: 1, unit_price: 30000, subtotal: 30000 },
    { name: "Mie Ayam", quantity: 1, unit_price: 20000, subtotal: 20000 },
    { name: "Kentang Goreng", quantity: 1, unit_price: 50000, subtotal: 50000 },
  ],
  subtotal: 100000,
  tax: 10000,
  service_charge: 5000,
  discount: 10000,
  grand_total: 105000,
}

test("calculateSplitResults menghitung porsi item, pajak, service, diskon proporsional dan daftar menu per peserta", () => {
  const participants = [
    { id: "p1", name: "Andi" },
    { id: "p2", name: "Budi" },
  ]
  const assignments = {
    0: { p1: 1 }, // Andi: 30.000
    1: { p2: 1 }, // Budi: 20.000
    2: { p1: 0.5, p2: 0.5 }, // Masing-masing 25.000 -> Andi 55.000 (55%), Budi 45.000 (45%)
  }

  const results = calculateSplitResults(sampleReceipt, participants, assignments)

  assert.equal(results.length, 2)
  assert.equal(results[0].itemTotal, 55000)
  assert.equal(results[0].taxShare, 5500)
  assert.equal(results[0].serviceShare, 2750)
  assert.equal(results[0].discountShare, 5500)
  assert.equal(results[0].total, 57750)
  assert.deepEqual(results[0].items, [
    { name: "Nasi Goreng", quantity: 1, amount: 30000 },
    { name: "Kentang Goreng", quantity: 0.5, amount: 25000 },
  ])

  assert.equal(results[1].itemTotal, 45000)
  assert.equal(results[1].taxShare, 4500)
  assert.equal(results[1].serviceShare, 2250)
  assert.equal(results[1].discountShare, 4500)
  assert.equal(results[1].total, 47250)
})

test("calculateSplitResults mempertahankan qty pecahan kurang dari 1 tanpa memaksanya menjadi 1", () => {
  const receipt: ConfirmedReceipt = {
    merchant_name: "Buah Segar",
    items: [{ name: "Anggur", quantity: 0.5, unit_price: 80000, subtotal: 40000 }],
    subtotal: 40000,
    tax: 0,
    service_charge: 0,
    discount: 0,
    grand_total: 40000,
  }

  const results = calculateSplitResults(
    receipt,
    [{ id: "p1", name: "Citra" }],
    { 0: { p1: 0.5 } }
  )

  assert.equal(results[0].itemTotal, 40000)
  assert.equal(results[0].total, 40000)
})

test("validateSplitAssignments toleran terhadap error floating-point IEEE-754", () => {
  const items = [
    { name: "Es Teh Pitcher", quantity: 1, unit_price: 30000, subtotal: 30000 },
    { name: "Tahu Crispy", quantity: 1, unit_price: 20000, subtotal: 20000 },
  ]
  const assignments = {
    // 0.3 + 0.6 + 0.1 === 0.9999999999999999
    0: { p1: 0.3, p2: 0.6, p3: 0.1 },
    // 0.1 + 0.1 + 0.1 + 0.7 === 1.0000000000000002
    1: { p1: 0.1, p2: 0.1, p3: 0.1, p4: 0.7 },
  }

  const validation = validateSplitAssignments(items, assignments)

  assert.equal(validation.isComplete, true)
  assert.deepEqual(validation.unassignedItems, [])
  assert.deepEqual(validation.overAssignedItems, [])
})

test("validateSplitAssignments melaporkan kekurangan dan kelebihan qty serta menolak nota kosong", () => {
  const emptyValidation = validateSplitAssignments([], {})
  assert.equal(emptyValidation.isComplete, false)

  const items = [
    { name: "Nasi Goreng", quantity: 2, unit_price: 25000, subtotal: 50000 },
    { name: "Es Jeruk", quantity: 1, unit_price: 10000, subtotal: 10000 },
  ]
  const validation = validateSplitAssignments(items, {
    0: { p1: 1 },
    1: { p1: 1, p2: 0.5 },
  })

  assert.equal(validation.isComplete, false)
  assert.equal(validation.unassignedItems.length, 1)
  assert.equal(validation.unassignedItems[0].name, "Nasi Goreng")
  assert.equal(validation.unassignedItems[0].difference, 1)
  assert.equal(validation.overAssignedItems.length, 1)
  assert.equal(validation.overAssignedItems[0].name, "Es Jeruk")
  assert.equal(validation.overAssignedItems[0].difference, 0.5)
})

test("splitItemEqually membagi rata ke 3 peserta dan lolos validasi", () => {
  const item = {
    name: "Pizza",
    quantity: 1,
    unit_price: 90000,
    subtotal: 90000,
  }
  const share = splitItemEqually(1, ["p1", "p2", "p3"])
  const validation = validateSplitAssignments([item], { 0: share })

  assert.equal(Object.keys(share).length, 3)
  assert.equal(validation.isComplete, true)
})

test("formatSplitResultText mempertahankan baris pemisah, mencantumkan item, menyembunyikan biaya 0, dan menyertakan info pembayaran", () => {
  const receipt: ConfirmedReceipt = {
    merchant_name: "Kedai Kopi",
    items: [{ name: "Kopi Susu", quantity: 2, unit_price: 20000, subtotal: 40000 }],
    subtotal: 40000,
    tax: 4000,
    service_charge: 0,
    discount: 0,
    grand_total: 44000,
  }
  const participants = [
    { id: "p1", name: "Andi" },
    { id: "p2", name: "Budi" },
  ]
  const results = calculateSplitResults(receipt, participants, {
    0: { p1: 1, p2: 1 },
  })

  const text = formatSplitResultText(receipt, results, "BCA 12345678 a.n. Andi")

  assert.match(text, /Hasil Split Bill\nMerchant: Kedai Kopi\nTotal Nota: Rp\s?44\.000\n\nAndi:/)
  assert.match(text, /Kopi Susu/)
  assert.match(text, /Pajak:/)
  assert.doesNotMatch(text, /Service:/)
  assert.doesNotMatch(text, /Diskon:/)
  assert.match(text, /\n\nPembayaran:\nBCA 12345678 a\.n\. Andi$/)
})

test("validateReceiptForConfirm menolak nota kosong, nama kosong, qty <= 0, dan harga negatif", () => {
  assert.notEqual(validateReceiptForConfirm([]), null)
  assert.notEqual(
    validateReceiptForConfirm([
      { name: "  ", quantity: 1, unit_price: 10000, subtotal: 10000 },
    ]),
    null
  )
  assert.notEqual(
    validateReceiptForConfirm([
      { name: "Teh", quantity: 0, unit_price: 10000, subtotal: 0 },
    ]),
    null
  )
  assert.notEqual(
    validateReceiptForConfirm([
      { name: "Teh", quantity: 1, unit_price: -5000, subtotal: -5000 },
    ]),
    null
  )
  assert.equal(
    validateReceiptForConfirm([
      { name: "Anggur", quantity: 0.5, unit_price: 40000, subtotal: 20000 },
    ]),
    null
  )
})
