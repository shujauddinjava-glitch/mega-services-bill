"use client";

import { useState, useEffect, useRef } from "react";

export default function Home() {
  // Row 2 States
  const [customerName, setCustomerName] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("INV-001");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [extraInfo, setExtraInfo] = useState("");

  // Row 3 States (Dynamic Book Rows)
  const [items, setItems] = useState([
    { id: 1, bookName: "", rate: "", discount: "" },
  ]);

  // Saved Book Names & Active Dropdown Row
  const [savedBooks, setSavedBooks] = useState([]);
  const [activeDropdownRow, setActiveDropdownRow] = useState(null);

  // Refs for Arrow & Enter Key Navigation
  const inputRefs = useRef({});

  // Row 4 State (Terms & Conditions)
  const [terms, setTerms] = useState(
    "1. Books once sold will not be taken back or exchanged.\n2. Subject to Hyderabad jurisdiction.\n3. Please check all items before signing."
  );

  // Auto-set today's date & load saved book names on page load
  useEffect(() => {
    const today = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    setInvoiceDate(today);

    const stored = localStorage.getItem("mega_services_books");
    if (stored) {
      setSavedBooks(JSON.parse(stored));
    }
  }, []);

  // Save a book name to recommendations list
  const saveBookRecommendation = (name) => {
    const cleanName = name.trim();
    if (cleanName && !savedBooks.includes(cleanName)) {
      const updated = [...savedBooks, cleanName];
      setSavedBooks(updated);
      localStorage.setItem("mega_services_books", JSON.stringify(updated));
    }
  };

  // Add a new book row (empty discount until Rate is entered)
  const addRow = () => {
    setItems((prev) => [
      ...prev,
      { id: Date.now(), bookName: "", rate: "", discount: "" },
    ]);
  };

  // Delete the last book row
  const deleteLastRow = () => {
    if (items.length > 1) {
      setItems(items.slice(0, -1));
    }
  };

  // Update a field in a specific row (auto-fills 1st row's discount when Rate is entered)
  const updateRow = (id, field, value) => {
    setItems((prevItems) => {
      const firstRowDiscount = prevItems[0]?.discount || "";
      return prevItems.map((item, idx) => {
        if (item.id !== id) return item;
        const updatedItem = { ...item, [field]: value };

        if (
          field === "rate" &&
          value !== "" &&
          idx > 0 &&
          item.discount === "" &&
          firstRowDiscount !== ""
        ) {
          updatedItem.discount = firstRowDiscount;
        }
        return updatedItem;
      });
    });
  };

  // Handle Enter & 4-Direction Arrow Keys inside table
  const handleKeyDown = (e, rowIndex, colIndex) => {
    const totalRows = items.length;
    const totalCols = 3;

    if (e.key === "ArrowRight") {
      const input = e.target;
      if (input.type === "number" || input.selectionStart === input.value.length) {
        if (colIndex < totalCols - 1) {
          e.preventDefault();
          inputRefs.current[`${rowIndex}-${colIndex + 1}`]?.focus();
        }
      }
    } else if (e.key === "ArrowLeft") {
      const input = e.target;
      if (input.type === "number" || input.selectionStart === 0) {
        if (colIndex > 0) {
          e.preventDefault();
          inputRefs.current[`${rowIndex}-${colIndex - 1}`]?.focus();
        }
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (rowIndex < totalRows - 1) {
        inputRefs.current[`${rowIndex + 1}-${colIndex}`]?.focus();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (rowIndex > 0) {
        inputRefs.current[`${rowIndex - 1}-${colIndex}`]?.focus();
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      setActiveDropdownRow(null);
      if (colIndex < totalCols - 1) {
        inputRefs.current[`${rowIndex}-${colIndex + 1}`]?.focus();
      } else {
        if (rowIndex < totalRows - 1) {
          inputRefs.current[`${rowIndex + 1}-0`]?.focus();
        } else {
          addRow();
          setTimeout(() => {
            inputRefs.current[`${rowIndex + 1}-0`]?.focus();
          }, 30);
        }
      }
    }
  };

  // Reset / New Bill
  const resetBill = () => {
    setCustomerName("");
    setCustomerAddress("");
    setCustomerPhone("");
    setExtraInfo("");
    setItems([{ id: Date.now(), bookName: "", rate: "", discount: "" }]);
  };

  // Calculate single row total (Rate - Discount %)
  const getRowTotal = (rate, discount) => {
    const r = parseFloat(rate) || 0;
    const d = parseFloat(discount) || 0;
    const discountAmount = (r * d) / 100;
    return Math.max(0, r - discountAmount);
  };

  // Calculate Grand Total
  const grandTotal = items.reduce(
    (sum, item) => sum + getRowTotal(item.rate, item.discount),
    0
  );

  // 1. Save as A4 PDF
  const handleSavePDF = () => {
    window.print();
  };

  // 2. Direct WhatsApp Share
  const handleWhatsAppShare = () => {
    const itemLines = items
      .filter((item) => item.bookName.trim() !== "")
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.bookName} - ₹${getRowTotal(
            item.rate,
            item.discount
          ).toFixed(2)}`
      )
      .join("\n");

    const message = `*MEGA SERVICES*\nInvoice No: ${invoiceNo}\nDate: ${invoiceDate}\nTo: ${
      customerName || "Customer"
    }\n\n*Books:*\n${itemLines}\n\n*Grand Total: ₹${grandTotal.toFixed(2)}*`;

    const cleanPhone = customerPhone.replace(/\D/g, "");
    const phonePrefix =
      cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const whatsappUrl = phonePrefix
      ? `https://wa.me{phonePrefix}?text=${encodeURIComponent(message)}`
      : `https://wa.me{encodeURIComponent(message)}`;

    window.open(whatsappUrl, "_blank");
  };

  return (
    <main className="min-h-screen bg-gray-200 py-8 print:bg-white print:py-0">
      {/* Top Action Bar (Hidden when printing) */}
      <div className="mx-auto mb-4 flex w-[210mm] justify-between print:hidden">
        <div className="flex gap-2">
          <button
            onClick={addRow}
            className="rounded bg-green-600 px-4 py-2 font-semibold text-white shadow hover:bg-green-700"
          >
            + Add Row
          </button>
          <button
            onClick={deleteLastRow}
            disabled={items.length <= 1}
            className="rounded bg-red-600 px-4 py-2 font-semibold text-white shadow hover:bg-red-700 disabled:opacity-50"
          >
            - Delete Row
          </button>
          <button
            onClick={resetBill}
            className="rounded bg-gray-600 px-4 py-2 font-semibold text-white shadow hover:bg-gray-700"
          >
            Clear / New Bill
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleSavePDF}
            className="rounded bg-blue-600 px-4 py-2 font-semibold text-white shadow hover:bg-blue-700"
          >
            Save PDF
          </button>
          <button
            onClick={handleWhatsAppShare}
            className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white shadow hover:bg-emerald-700"
          >
            WhatsApp Share
          </button>
        </div>
      </div>

      {/* Exact A4 Sheet Container with Full Border Outline */}
      <div className="mx-auto flex min-h-[297mm] w-[210mm] flex-col border-2 border-black bg-white p-6 shadow-lg print:m-0 print:border-2 print:border-black print:shadow-none">
        
        {/* ROW 1: Permanent MEGA SERVICES Header */}
        <header className="border-b-2 border-black pb-4 text-center">
          <h1 className="text-3xl font-extrabold tracking-wide uppercase">
            MEGA SERVICES
          </h1>
          <p className="mt-1 text-sm text-gray-800">
            Shop No. 12, Main Road, Hyderabad, Telangana - 500001
          </p>
          <p className="mt-0.5 text-sm font-medium text-gray-800">
            Email: megaservices@example.com | Cell: +91 98765 43210
          </p>
        </header>

        {/* ROW 2: 2 Columns (Left: Customer Details | Right: Invoice No & Auto Date) */}
        <section className="grid grid-cols-2 border-b-2 border-black text-sm">
          {/* Column 1: Left Side */}
          <div className="space-y-1.5 border-r border-black p-3">
            <div className="flex items-center gap-2">
              <span className="w-20 font-bold">To / Name:</span>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="flex-1 border-b border-dashed border-gray-400 px-1 focus:border-black focus:outline-none print:border-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-20 font-bold">Address:</span>
              <input
                type="text"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                className="flex-1 border-b border-dashed border-gray-400 px-1 focus:border-black focus:outline-none print:border-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-20 font-bold">Phone:</span>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="flex-1 border-b border-dashed border-gray-400 px-1 focus:border-black focus:outline-none print:border-none"
              />
            </div>
          </div>
                    {/* Column 2: Right Side */}
          <div className="space-y-1.5 p-3">
            <div className="flex items-center gap-2">
              <span className="w-24 font-bold">Invoice No:</span>
              <input
                type="text"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="flex-1 border-b border-dashed border-gray-400 px-1 font-semibold focus:border-black focus:outline-none print:border-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-24 font-bold">Date:</span>
              <input
                type="text"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="flex-1 border-b border-dashed border-gray-400 px-1 focus:border-black focus:outline-none print:border-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-24 font-bold">Ref / Note:</span>
              <input
                type="text"
                value={extraInfo}
                onChange={(e) => setExtraInfo(e.target.value)}
                className="flex-1 border-b border-dashed border-gray-400 px-1 focus:border-black focus:outline-none print:border-none"
              />
            </div>
          </div>
        </section>

        {/* ROW 3: 5-Column Book Table */}
        <section className="flex-1 pt-4">
          <table className="w-full border-collapse border border-black text-sm">
            <thead>
              <tr className="bg-gray-100">
                <th className="w-14 border border-black p-2 text-center">Sl. No</th>
                <th className="border border-black p-2 text-left">Book Name</th>
                <th className="w-24 border border-black p-2 text-right">Rate (₹)</th>
                <th className="w-24 border border-black p-2 text-right">Discount (%)</th>
                <th className="w-28 border border-black p-2 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const rowTotal = getRowTotal(item.rate, item.discount);
                const matchingBooks = savedBooks.filter(
                  (b) =>
                    item.bookName.trim() !== "" &&
                    b.toLowerCase().includes(item.bookName.toLowerCase()) &&
                    b.toLowerCase() !== item.bookName.toLowerCase()
                );

                return (
                  <tr key={item.id}>
                    <td className="border border-black p-2 text-center font-medium">
                      {index + 1}
                    </td>

                    {/* Book Name with Exact-Below Custom Recommendation Dropdown */}
                    <td className="relative border border-black p-1.5">
                      <input
                        ref={(el) => (inputRefs.current[`${index}-0`] = el)}
                        type="text"
                        value={item.bookName}
                        onFocus={() => setActiveDropdownRow(item.id)}
                        onChange={(e) => {
                          updateRow(item.id, "bookName", e.target.value);
                          setActiveDropdownRow(item.id);
                        }}
                        onBlur={(e) => {
                          saveBookRecommendation(e.target.value);
                          setTimeout(() => setActiveDropdownRow(null), 150);
                        }}
                        onKeyDown={(e) => handleKeyDown(e, index, 0)}
                        placeholder={index === 0 ? "Enter title" : ""}
                        autoComplete="off"
                        className="w-full px-1 focus:outline-none"
                      />

                      {activeDropdownRow === item.id &&
                        matchingBooks.length > 0 && (
                          <ul className="absolute top-full left-0 z-20 max-h-40 w-full overflow-y-auto border border-black bg-white shadow-md print:hidden">
                            {matchingBooks.map((book, bIdx) => (
                              <li
                                key={bIdx}
                                onMouseDown={() => {
                                  updateRow(item.id, "bookName", book);
                                  setActiveDropdownRow(null);
                                }}
                                className="cursor-pointer border-b border-gray-100 px-2 py-1 text-left text-sm hover:bg-blue-50"
                              >
                                {book}
                              </li>
                            ))}
                          </ul>
                        )}
                    </td>

                    {/* Rate Input */}
                    <td className="border border-black p-1.5">
                      <input
                        ref={(el) => (inputRefs.current[`${index}-1`] = el)}
                        type="number"
                        value={item.rate}
                        onChange={(e) =>
                          updateRow(item.id, "rate", e.target.value)
                        }
                        onKeyDown={(e) => handleKeyDown(e, index, 1)}
                        className="w-full px-1 text-right focus:outline-none"
                      />
                    </td>

                    {/* Discount Input */}
                    <td className="border border-black p-1.5">
                      <input
                        ref={(el) => (inputRefs.current[`${index}-2`] = el)}
                        type="number"
                        value={item.discount}
                        onChange={(e) =>
                          updateRow(item.id, "discount", e.target.value)
                        }
                        onKeyDown={(e) => handleKeyDown(e, index, 2)}
                        className="w-full px-1 text-right focus:outline-none"
                      />
                    </td>

                    {/* Auto Row Total */}
                    <td className="border border-black p-2 text-right font-semibold">
                      {rowTotal.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 font-bold">
                <td
                  colSpan={4}
                  className="border border-black p-2 text-right uppercase"
                >
                  Grand Total
                </td>
                <td className="border border-black p-2 text-right text-base">
                  ₹ {grandTotal.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        {/* ROW 4: Terms & Conditions (Left) + Signatures & Stamp Space (Right) */}
        <footer className="mt-12 grid grid-cols-12 items-end gap-4 border-t-2 border-black pt-6 pb-4 text-xs">
          {/* Left: Terms & Conditions */}
          <div className="col-span-6">
            <p className="mb-1.5 font-bold uppercase">Terms &amp; Conditions:</p>
            <textarea
              rows={4}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full resize-none border border-dashed border-gray-300 p-1.5 text-gray-800 focus:border-black focus:outline-none print:border-none print:p-0"
            />
          </div>

          {/* Center-Right: Receiver Sign & Stamp */}
          <div className="col-span-3 text-center">
            <div className="h-20"></div>
            <p className="border-t border-black pt-1.5 font-semibold">
              Receiver Sign &amp; Stamp
            </p>
          </div>

          {/* Far-Right: For MEGA SERVICES (Authorized Signature) */}
          <div className="col-span-3 text-center">
            <p className="mb-14 font-bold">For MEGA SERVICES</p>
            <p className="border-t border-black pt-1.5 font-semibold">
              Authorized&apos;s Signature
            </p>
          </div>
        </footer>

      </div>
    </main>
  );
}

          
