"use client";

import { useState, useEffect, useRef } from "react";

const createEmptyRow = (id) => ({
  id,
  bookName: "",
  qty: "",
  rate: "",
  discount: "",
});

export default function Home() {
  const billRef = useRef(null);
  // Row 2 States
  const [customerName, setCustomerName] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("091");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [transport, setTransport] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");

  // Row 3 States (21 Rows to Fill Full A4 Page with Zero Extra Gap)
  const [items, setItems] = useState(() =>
    Array.from({ length: 21 }, (_, i) => createEmptyRow(i + 1))
  );

  // Saved Book Names & Dropdown Navigation States
  const [savedBooks, setSavedBooks] = useState([]);
  const [activeDropdownRow, setActiveDropdownRow] = useState(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  // Refs for Arrow & Enter Key Navigation
  const metaRefs = useRef([]);
  const inputRefs = useRef({});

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
    useEffect(() => {
    const draft = localStorage.getItem("mega_bill_draft");
    if (draft) {
      const data = JSON.parse(draft);
      if (data.customerName) setCustomerName(data.customerName);
      if (data.customerAddress) setCustomerAddress(data.customerAddress);
      if (data.customerPhone) setCustomerPhone(data.customerPhone);
      if (data.invoiceNo) setInvoiceNo(data.invoiceNo);
      if (data.transport) setTransport(data.transport);
      if (data.vehicleNo) setVehicleNo(data.vehicleNo);
      if (data.items) setItems(data.items);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "mega_bill_draft",
      JSON.stringify({
        customerName,
        customerAddress,
        customerPhone,
        invoiceNo,
        transport,
        vehicleNo,
        items,
      })
    );
  }, [customerName, customerAddress, customerPhone, invoiceNo, transport, vehicleNo, items]);


  // Save a book name to recommendations list
  const saveBookRecommendation = (name) => {
    const cleanName = name.trim();
    if (cleanName && !savedBooks.includes(cleanName)) {
      const updated = [...savedBooks, cleanName];
      setSavedBooks(updated);
      localStorage.setItem("mega_services_books", JSON.stringify(updated));
    }
  };

  // Add a new book row
  const addRow = () => {
    setItems((prev) => [...prev, createEmptyRow(Date.now())]);
  };

  // Delete the last book row
  const deleteLastRow = () => {
    if (items.length > 1) {
      setItems(items.slice(0, -1));
    }
  };

  // Update a field in a specific row
  const updateRow = (id, field, value) => {
    setItems((prevItems) => {
      const firstRowDiscount = prevItems[0]?.discount || "";
      return prevItems.map((item, idx) => {
        if (item.id !== id) return item;
        const updatedItem = { ...item, [field]: value };

        // Auto-apply 1st row's discount when Rate is entered on row 2+
        if (
          field === "rate" &&
          value !== "" &&
          idx > 0 &&
          item.discount === "" &&
          firstRowDiscount !== ""
        ) {
          updatedItem.discount = firstRowDiscount;
        }

        // Auto-clear discount if Book Name, Qty, and Rate are all cleared
        if (
          updatedItem.bookName.trim() === "" &&
          updatedItem.qty === "" &&
          updatedItem.rate === ""
        ) {
          updatedItem.discount = "";
        }

        return updatedItem;
      });
    });
  };

  // Handle Enter & 4-Direction Arrow Keys in Row 2 (Header Meta Fields)
  const handleMetaKeyDown = (e, idx) => {
    const input = e.target;
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      if (idx < 6) {
        metaRefs.current[idx + 1]?.focus();
      } else {
        inputRefs.current["0-0"]?.focus();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (idx > 0) {
        metaRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === "ArrowRight") {
      if (input.selectionStart === input.value.length && idx <= 2) {
        e.preventDefault();
        metaRefs.current[idx + 3]?.focus();
      }
    } else if (e.key === "ArrowLeft") {
      if (input.selectionStart === 0 && idx >= 3) {
        e.preventDefault();
        metaRefs.current[idx - 3]?.focus();
      }
    }
  };

  // Handle Enter & 4-Direction Arrow Keys inside Row 3 Table + Dropdown Navigation
  const handleKeyDown = (e, rowIndex, colIndex, matchingBooks = []) => {
    const totalRows = items.length;
    const totalCols = 4;
    const currentItem = items[rowIndex];
    const isDropdownOpen =
      colIndex === 0 &&
      activeDropdownRow === currentItem.id &&
      matchingBooks.length > 0;

    // 1. If Book Name dropdown is open, ArrowDown / ArrowUp / Enter navigate inside dropdown
    if (isDropdownOpen) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < matchingBooks.length - 1 ? prev + 1 : 0
        );
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : matchingBooks.length - 1
        );
        return;
      }
      if (e.key === "Enter" && highlightedIndex >= 0) {
        e.preventDefault();
        const chosenBook = matchingBooks[highlightedIndex];
        updateRow(currentItem.id, "bookName", chosenBook);
        setActiveDropdownRow(null);
        setHighlightedIndex(-1);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setActiveDropdownRow(null);
        setHighlightedIndex(-1);
        return;
      }
    }

    // 2. Normal 4-Direction Grid Navigation
    if (e.key === "ArrowRight") {
      const input = e.target;
      if (input.type === "number" || input.selectionStart === input.value.length) {
        if (colIndex < totalCols - 1) {
          e.preventDefault();
          setActiveDropdownRow(null);
          inputRefs.current[`${rowIndex}-${colIndex + 1}`]?.focus();
        }
      }
    } else if (e.key === "ArrowLeft") {
      const input = e.target;
      if (input.type === "number" || input.selectionStart === 0) {
        if (colIndex > 0) {
          e.preventDefault();
          setActiveDropdownRow(null);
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
      } else {
        metaRefs.current[6]?.focus();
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

  // // Reset / New Bill
  // const resetBill = () => {
  //   setCustomerName("");
  //   setCustomerAddress("");
  //   setCustomerPhone("");
  //   setTransport("");
  //   setVehicleNo("");
  //   setItems(Array.from({ length: 21 }, (_, i) => createEmptyRow(Date.now() + i)));
  // };

    // Reset / New Bill
  const resetBill = () => {
    setCustomerName("");
    setCustomerAddress("");
    setCustomerPhone("");
    setTransport("");
    setVehicleNo("");
    setItems(Array.from({ length: 21 }, (_, i) => createEmptyRow(Date.now() + i)));
    localStorage.removeItem("mega_bill_draft");
  };


  // Calculate single row total: defaults Qty to 1 if Rate is entered without Qty
  const getRowTotal = (qty, rate, discount) => {
    const r = parseFloat(rate) || 0;
    const q = qty === "" ? (r > 0 ? 1 : 0) : parseFloat(qty) || 0;
    const d = parseFloat(discount) || 0;
    const gross = q * r;
    const discountAmount = (gross * d) / 100;
    return Math.max(0, gross - discountAmount);
  };

  // Calculate Totals (also counts auto-1 qty when Rate is entered)
  const totalQty = items.reduce((sum, item) => {
    const r = parseFloat(item.rate) || 0;
    const q = item.qty === "" ? (r > 0 ? 1 : 0) : parseFloat(item.qty) || 0;
    return sum + q;
  }, 0);

  const grandTotal = items.reduce(
    (sum, item) => sum + getRowTotal(item.qty, item.rate, item.discount),
    0
  );

  // 1. Save as A4 PDF
  const handleSavePDF = () => {
    window.print();
  };


  //   // 2. Direct WhatsApp Share (PDF on Mobile, Text fallback on Desktop)
  // const handleWhatsAppShare = async () => {
  //   const element = billRef.current;
  //   if (!element) return;

  //   try {
  //     const html2pdf = (await import("html2pdf.js")).default;
  //     const opt = {
  //       margin: 5,
  //       filename: `Invoice_${invoiceNo || "Bill"}.pdf`,
  //       image: { type: "jpeg", quality: 0.98 },
  //       html2canvas: { scale: 2 },
  //       jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
  //     };

  //     const pdfBlob = await html2pdf().set(opt).from(element).output("blob");
  //     const pdfFile = new File(
  //       [pdfBlob],
  //       `Invoice_${invoiceNo || "Bill"}.pdf`,
  //       { type: "application/pdf" }
  //     );

  //     if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
  //       await navigator.share({
  //         files: [pdfFile],
  //         title: `Invoice ${invoiceNo}`,
  //         text: `Invoice from MEGA SERVICES`,
  //       });
  //       return;
  //     }
  //   } catch (error) {
  //     console.error("PDF share failed:", error);
  //   }

  //   // 2. Direct WhatsApp Share (PDF on Mobile, Text fallback on Desktop)
  // const handleWhatsAppShare = async () => {
  //   const element = billRef.current;
  //   if (!element) return;

  //   try {
  //     const html2pdf = (await import("html2pdf.js")).default;
  //     const opt = {
  //       margin: 5,
  //       filename: `Invoice_${invoiceNo || "Bill"}.pdf`,
  //       image: { type: "jpeg", quality: 0.98 },
  //       html2canvas: { scale: 2 },
  //       jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
  //     };

  //     const pdfBlob = await html2pdf().set(opt).from(element).output("blob");
  //     const pdfFile = new File(
  //       [pdfBlob],
  //       `Invoice_${invoiceNo || "Bill"}.pdf`,
  //       { type: "application/pdf" }
  //     );

  //     if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
  //       await navigator.share({
  //         files: [pdfFile],
  //         title: `Invoice ${invoiceNo}`,
  //         text: `Invoice from MEGA SERVICES`,
  //       });
  //       return;
  //     }
  //   } catch (error) {
  //     console.error("PDF share failed:", error);
  //   }

  //       // Fallback (Desktop ke liye text share)
  //   const itemLines = items
  //     .filter((item) => item.bookName.trim() !== "" || parseFloat(item.rate) > 0)
  //     .map((item, idx) => {
  //       const effectiveQty = item.qty === "" ? 1 : item.qty;
  //       return `${idx + 1}. ${item.bookName || "Book"} (${effectiveQty} x ₹${
  //         item.rate || 0
  //       }) = ₹${getRowTotal(item.qty, item.rate, item.discount).toFixed(2)}`;
  //     })
  //     .join("\n");

  //   const message = `*MEGA SERVICES*\nInvoice No: ${invoiceNo}\nDate: ${invoiceDate}\nM/s: ${
  //     customerName || "Customer"
  //   }\n\n*Books:*\n${itemLines}\n\n*Grand Total: ₹${grandTotal.toFixed(2)}*`;

        
  //   // const whatsappUrl = `https://whatsapp.com{encodeURIComponent(message)}`;
  //   // const whatsappUrl = `https://whatsapp.com{encodeURIComponent(message)}`;
  //   //     const baseUrl = "https://whatsapp.com";
  //   // const whatsappUrl = `${baseUrl}?text=${encodeURIComponent(message)}`;

  //   // const baseUrl = "https://whatsapp.com";
  //   // const whatsappUrl = `${baseUrl}?text=${encodeURIComponent(message)}`;

  //       // ✅ YEH EXACT 2 LINES COPY-PASTE KAREIN:
  //   // const baseUrl = "https://" + "https://whatsapp.com" + "/send";
  //   // const whatsappUrl = `${baseUrl}?text=${encodeURIComponent(message)}`;

  //       // ❌ PURANI GALAT LINE HATAYEIN, AUR SIRF YEH LIKHEIN:
  //   const baseUrl = ["https://", "api.", "whatsapp.com", "/send"].join("");
  //   const whatsappUrl = `${baseUrl}?text=${encodeURIComponent(message)}`;




  //   window.open(whatsappUrl, "_blank");
  // };





  //   // 2. Direct WhatsApp PDF Share (Clean A4 PDF without CSS crash)
  // const handleWhatsAppShare = async () => {
  //   try {
  //     const { jsPDF } = await import("jspdf");
  //     const autoTable = (await import("jspdf-autotable")).default;

  //     const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  //     // Header
  //     doc.setFontSize(18);
  //     doc.setFont("helvetica", "bold");
  //     doc.text("MEGA SERVICES", 105, 18, { align: "center" });

  //     doc.setFontSize(10);
  //     doc.setFont("helvetica", "normal");
  //     doc.text("Leading in Monopoly Books", 105, 24, { align: "center" });
  //     doc.text("Plot No. 76, Bharath Nagar, Neknampur, Manikonda, Hyderabad - 500 089", 105, 29, { align: "center" });
  //     doc.text("E-mail: megaservices55@gmail.com | Cell: +91 90304 61568", 105, 34, { align: "center" });

  //     // Customer & Invoice Details
  //     doc.line(14, 38, 196, 38);
  //     doc.setFontSize(10);
  //     doc.text(`M/s: ${customerName || "Customer"}`, 14, 45);
  //     doc.text(`Address: ${customerAddress || "-"}`, 14, 51);
  //     doc.text(`Phone: ${customerPhone || "-"}`, 14, 57);

  //     doc.text(`Invoice No: ${invoiceNo}`, 140, 45);
  //     doc.text(`Date: ${invoiceDate}`, 140, 51);
  //     doc.text(`Transport: ${transport || "-"}`, 140, 57);

  //     // Table Rows
  //     const tableRows = items
  //       .filter((item) => item.bookName.trim() !== "" || parseFloat(item.rate) > 0)
  //       .map((item, idx) => {
  //         const effectiveQty = item.qty === "" ? 1 : item.qty;
  //         const total = getRowTotal(item.qty, item.rate, item.discount).toFixed(2);
  //         return [
  //           idx + 1,
  //           item.bookName || "Book",
  //           effectiveQty,
  //           item.rate || "0",
  //           item.discount ? `${item.discount}%` : "0%",
  //           total,
  //         ];
  //       });

  //     autoTable(doc, {
  //       startY: 63,
  //       head: [["S.No.", "Description of Books", "Qty", "Rate", "Disc", "Total"]],
  //       body: tableRows,
  //       foot: [["", "TOTAL", totalQty, "", "NET AMOUNT", `Rs. ${grandTotal.toFixed(2)}`]],
  //       theme: "grid",
  //       styles: { fontSize: 9 },
  //       headStyles: { fillColor: [15, 41, 92] },
  //       // footStyles: { fillColor:, textColor: [255, 255, 255] },
  //       footStyles: { fillColor: "#0f295c", textColor: "#ffffff" },

  //     });

  //     const pdfBlob = doc.output("blob");
  //     const pdfFile = new File([pdfBlob], `Invoice_${invoiceNo || "Bill"}.pdf`, {
  //       type: "application/pdf",
  //     });

  //     if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
  //       await navigator.share({
  //         files: [pdfFile],
  //         title: `Invoice ${invoiceNo}`,
  //         text: `Invoice from MEGA SERVICES`,
  //       });
  //       return;
  //     } else {
  //       doc.save(`Invoice_${invoiceNo || "Bill"}.pdf`);
  //       alert("PDF downloaded! Desktop browser direct file share support nahi karta, ab WhatsApp mein file attach karein.");
  //     }
  //   } catch (error) {
  //     console.error("PDF generation error:", error);
  //     alert("Error: " + error.message);
  //   }
  // };




    // 2. Direct WhatsApp Share (Exact Same A4 Bill Format as Save PDF)
  const handleWhatsAppShare = async () => {
    const element = billRef.current;
    if (!element) return;

    try {
      const html2canvas = (await import("html2canvas-pro")).default;
      const { jsPDF } = await import("jspdf");

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        onclone: (clonedDoc) => {
          clonedDoc.querySelectorAll("input").forEach((inp) => {
            inp.placeholder = "";
          });
        },
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.98);
      const doc = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      });

  //     const pdfWidth = 210;
  //     const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
  //     doc.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);

  //     const pdfBlob = doc.output("blob");
  //     const pdfFile = new File([pdfBlob], `Invoice_${invoiceNo || "Bill"}.pdf`, {
  //       type: "application/pdf",
  //     });

  //     if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
  //       await navigator.share({
  //         files: [pdfFile],
  //         title: `Invoice ${invoiceNo}`,
  //         text: `Invoice from MEGA SERVICES`,
  //       });
  //       return;
  //     } else {
  //       doc.save(`Invoice_${invoiceNo || "Bill"}.pdf`);
  //       alert("Exact A4 PDF download ho gayi hai! Desktop browser direct file share support nahi karta, ab WhatsApp mein attach karein.");
  //     }
  //   } catch (error) {
  //     console.error("PDF share error:", error);
  //     alert("Error: " + error.message);
  //   }
  // };
        const pdfWidth = 210;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      doc.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);

      const pdfBlob = doc.output("blob");
      const pdfFile = new File([pdfBlob], `${invoiceNo || "Bill"}_Mega_Services.pdf`, {
        type: "application/pdf",
      });

      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: `${invoiceNo} Mega Services`,
          text: `Invoice from MEGA SERVICES`,
        });
        return;
      } else {
        doc.save(`${invoiceNo || "Bill"}_Mega_Services.pdf`);
        alert("Exact A4 PDF download ho gayi hai! Desktop browser direct file share support nahi karta, ab WhatsApp mein attach karein.");
      }
    } catch (error) {
      console.error("PDF share error:", error);
      alert("Error: " + error.message);
    }
  };






   


  return (
    <main className="min-h-screen bg-gray-200 py-6 print:bg-white print:py-0">
      {/* Top Action Bar (Hidden when printing) */}
      <div className="mx-auto mb-3 flex w-[210mm] justify-between print:hidden">
        <div className="flex gap-2">
          <button
            onClick={addRow}
            className="rounded bg-green-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow hover:bg-green-700"
          >
            + Add Row
          </button>
          <button
            onClick={deleteLastRow}
            disabled={items.length <= 1}
            className="rounded bg-red-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow hover:bg-red-700 disabled:opacity-50"
          >
            - Delete Row
          </button>
          <button
            onClick={resetBill}
            className="rounded bg-gray-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow hover:bg-gray-700"
          >
            Clear / New Bill
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleSavePDF}
            className="rounded bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow hover:bg-blue-700"
          >
            Save PDF
          </button>
          <button
            onClick={handleWhatsAppShare}
            className="rounded bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow hover:bg-emerald-700"
          >
            WhatsApp Share
          </button>
        </div>
      </div>


  

      {/* Exact A4 Sheet Container with Outer Margin & Full-Width Inner Box */}
      <div
        ref={billRef}
        className="mx-auto w-[210mm] min-h-[297mm] bg-white p-5 shadow-lg print:m-0 print:p-5 print:shadow-none"
      >
        <div className="flex min-h-[285mm] flex-col border-2 border-black">
          
          {/* ROW 1: Permanent MEGA SERVICES Header (Navy Blue Theme) */}
          <header className="border-b-2 border-black px-4 py-3 text-center">
            <div className="inline-block bg-[#D4D7DC] px-4 py-0.5 text-[11px] font-bold tracking-widest text-BLACK uppercase">
              CASH BILL / INVOICE / CREDIT NOTE
            </div>
            <h1 className="mt-1 text-4xl font-black tracking-wide text-[#0f295c] uppercase">
              MEGA SERVICES
            </h1>
            <div className="mt-0.5 inline-block bg-[#254e9c] px-5 py-0.5 text-xs font-semibold italic tracking-wide text-white">
              Leading in Monopoly Books
            </div>
            <p className="mt-1.5 text-xs text-gray-900">
              Plot No. 76, Bharath Nagar, Neknampur, YSR Commeti Hall, Neknampur, Manikonda, K.V. Rangareddy, Telangana - 500 089.
            </p>
                        <p className="mt-0.5 text-xs text-gray-900">
              <span className="font-bold">E-mail: </span> megaservices55@gmail.com |{" "}
              <span className="font-bold">Cell: </span> +91 90304 61568
            </p>

          </header>

          {/* ROW 2: 2 Columns (Touching Left/Right Box Edges) */}
          <section className="grid grid-cols-12 border-b-2 border-black text-xs">
            {/* Column 1: Left Side (7 cols) */}
            <div className="col-span-7 space-y-2 border-r border-black p-2.5">
              <div className="flex items-center gap-2">
                <span className="w-16 font-bold"> M / S :</span>
                <input
                  ref={(el) => (metaRefs.current[0] = el)}
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  onKeyDown={(e) => handleMetaKeyDown(e, 0)}
                  className="flex-1 border-b border-dotted border-black px-1 font-semibold focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-16 font-bold">Address :</span>
                <input
                  ref={(el) => (metaRefs.current[1] = el)}
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  onKeyDown={(e) => handleMetaKeyDown(e, 1)}
                  className="flex-1 border-b border-dotted border-black px-1 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-16 font-bold">Phone No :</span>
                <input
                  ref={(el) => (metaRefs.current[2] = el)}
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  onKeyDown={(e) => handleMetaKeyDown(e, 2)}
                  className="flex-1 border-b border-dotted border-black px-1 focus:outline-none"
                />
              </div>
            </div>

            {/* Column 2: Right Side (5 cols) */}
            <div className="col-span-5 space-y-1.5 p-2.5">
              <div className="flex items-center gap-2">
                <span className="w-20 font-bold">Invoice No :</span>
                <input
                  ref={(el) => (metaRefs.current[3] = el)}
                  type="text"
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  onKeyDown={(e) => handleMetaKeyDown(e, 3)}
                  className="flex-1 border-b border-dotted border-black px-1 font-bold text-red-700 focus:outline-none print:text-black"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-20 font-bold">Date :</span>
                <input
                  ref={(el) => (metaRefs.current[4] = el)}
                  type="text"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  onKeyDown={(e) => handleMetaKeyDown(e, 4)}
                  className="flex-1 border-b border-dotted border-black px-1 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-20 font-bold">Transport :</span>
                <input
                  ref={(el) => (metaRefs.current[5] = el)}
                  type="text"
                  value={transport}
                  onChange={(e) => setTransport(e.target.value)}
                  onKeyDown={(e) => handleMetaKeyDown(e, 5)}
                  className="flex-1 border-b border-dotted border-black px-1 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-20 font-bold">Vehicle No :</span>
                <input
                  ref={(el) => (metaRefs.current[6] = el)}
                  type="text"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  onKeyDown={(e) => handleMetaKeyDown(e, 6)}
                  className="flex-1 border-b border-dotted border-black px-1 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* ROW 3: 6-Column Book Table (Flush with Left/Right Outer Border) */}
          <section className="flex-1">
            <table className="w-full border-collapse text-xs">

              {/* <thead>
                <tr className="border-b border-black bg-gray-100">
                  <th className="w-11 border-r border-black py-1.5 text-center">S.No.</th>
                  <th className="border-r border-black px-2 py-1.5 text-left">Description of Books</th>
                  <th className="w-16 border-r border-black px-1.5 py-1.5 text-right">Qty</th>
                  <th className="w-20 border-r border-black px-1.5 py-1.5 text-right">Rate (₹)</th>
                  <th className="w-16 border-r border-black px-1.5 py-1.5 text-right">Discount</th>
                  <th className="w-24 px-2 py-1.5 text-right">Total (₹)</th>
                </tr>
              </thead> */}

              <thead>
                <tr className="border-b border-black bg-gray-100">
                  <th className="w-11 border-r border-black py-1.5 text-center">S.No.</th>
                  <th className="border-r border-black px-2 py-1.5 text-center">Description of Books</th>
                  <th className="w-16 border-r border-black px-1.5 py-1.5 text-center">Qty</th>
                  <th className="w-20 border-r border-black px-1.5 py-1.5 text-center">Rate (₹)</th>
                  <th className="w-16 border-r border-black px-1.5 py-1.5 text-center">Discount</th>
                  <th className="w-24 px-2 py-1.5 text-center">Total (₹)</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item, index) => {
                  const hasValues = item.qty !== "" || item.rate !== "";
                  const rowTotal = getRowTotal(item.qty, item.rate, item.discount);
                  const matchingBooks = savedBooks.filter(
                    (b) =>
                      item.bookName.trim() !== "" &&
                      b.toLowerCase().includes(item.bookName.toLowerCase()) &&
                      b.toLowerCase() !== item.bookName.toLowerCase()
                  );

                  return (
                    <tr key={item.id} className="h-7 border-b border-black">
                      <td className="border-r border-black text-center font-medium">
                        {index + 1}
                      </td>

                      {/* Description of Books with Arrow-Navigable Dropdown */}
                      <td className="relative border-r border-black px-1.5">
                        <input
                          ref={(el) => (inputRefs.current[`${index}-0`] = el)}
                          type="text"
                          value={item.bookName}
                          onFocus={() => {
                            setActiveDropdownRow(item.id);
                            setHighlightedIndex(-1);
                          }}
                          // onChange={(e) => {
                          //   updateRow(item.id, "bookName", e.target.value);
                          //   const val = e.target.value;
                          //   const formatted = val.charAt(0).toUpperCase() + val.slice(1);
                          //   setActiveDropdownRow(item.id);
                          //   setHighlightedIndex(-1);
                          // }}

                          onChange={(e) => {
                            const val = e.target.value;
                            const formatted = val.charAt(0).toUpperCase() + val.slice(1);
                            updateRow(item.id, "bookName", formatted);
                            setActiveDropdownRow(item.id);
                            setHighlightedIndex(-1);
                          }}



                          onBlur={(e) => {
                            saveBookRecommendation(e.target.value);
                            setTimeout(() => {
                              setActiveDropdownRow(null);
                              setHighlightedIndex(-1);
                            }, 150);
                          }}
                          onKeyDown={(e) =>
                            handleKeyDown(e, index, 0, matchingBooks)
                          }
                          placeholder={index === 0 ? "Enter title" : "" }
                          autoComplete="off"
                          className="w-full focus:outline-none"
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
                                                                        setHighlightedIndex(-1);
                                  }}
                                  className={`cursor-pointer border-b border-gray-100 px-2 py-1 text-left text-xs ${
                                    highlightedIndex === bIdx
                                      ? "bg-blue-600 text-white"
                                      : "hover:bg-blue-50"
                                  }`}
                                >
                                  {book}
                                </li>
                              ))}
                            </ul>
                          )}
                      </td>

                      {/* Qty Input */}
                      <td className="border-r border-black px-1">
                        <input
                          ref={(el) => (inputRefs.current[`${index}-1`] = el)}
                          type="number"
                          value={item.qty}
                          onChange={(e) =>
                            updateRow(item.id, "qty", e.target.value)
                          }
                          onKeyDown={(e) => handleKeyDown(e, index, 1)}
                          className="w-full text-right focus:outline-none"
                        />
                      </td>

                      {/* Rate Input */}
                      <td className="border-r border-black px-1">
                        <input
                          ref={(el) => (inputRefs.current[`${index}-2`] = el)}
                          type="number"
                          value={item.rate}
                          onChange={(e) =>
                            updateRow(item.id, "rate", e.target.value)
                          }
                          onKeyDown={(e) => handleKeyDown(e, index, 2)}
                          className="w-full text-right focus:outline-none"
                        />
                      </td>

                      {/* Discount Input */}
                      <td className="border-r border-black px-1">
                        <input
                          ref={(el) => (inputRefs.current[`${index}-3`] = el)}
                          type="number"
                          value={item.discount}
                          onChange={(e) =>
                            updateRow(item.id, "discount", e.target.value)
                          }
                          onKeyDown={(e) => handleKeyDown(e, index, 3)}
                          className="w-full text-right focus:outline-none"
                        />
                      </td>

                      {/* Auto Row Total */}
                      <td className="px-2 text-right font-semibold">
                        {hasValues ? rowTotal.toFixed(2) : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-black bg-gray-100 font-bold">
                  <td
                    colSpan={2}
                    className="border-r border-black px-2 py-1.5 text-right uppercase"
                  >
                    Total
                  </td>
                  <td className="border-r border-black px-1.5 py-1.5 text-right">
                    {totalQty > 0 ? totalQty : ""}
                  </td>
                  <td
                    colSpan={2}
                    className="border-r border-black bg-[#0f295c] px-2 py-1.5 text-right text-white uppercase"
                  >
                    NET AMOUNT Rs.
                  </td>
                  <td className="px-2 py-1.5 text-right text-sm">
                    {grandTotal.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </section>

                    {/* ROW 4: Fixed Terms & Conditions (No Scroll) + Signatures & Stamp Space */}
          <footer className="mt-auto grid grid-cols-12 items-stretch gap-4 border-t-0 border-black px-3 pt-3 pb-2.5 text-[11px]">
            {/* Left: Fixed Terms & Conditions */}
            <div className="col-span-6">
              <p className="mb-1 font-bold underline">Terms &amp; Conditions</p>
              <ol className="list-inside list-decimal space-y-0.5 leading-snug text-gray-900">
                <li>Books / Goods once sold will not be taken back or exchanged.</li>
                <li>All disputes subject to Hyderabad Jurisdiction only.</li>
                <li>Full Payment should be made with in 60 days from the date of supply.</li>
                <li>Maximum returns 10% only.</li>
                <li>If MRP is changed or Manipulate Book will not be returned.</li>
              </ol>
              <p className="mt-1 font-bold">E &amp; O.E.</p>
            </div>

            {/* Center-Right: Receiver Signature with Stamp */}
            <div className="col-span-3 flex flex-col justify-end text-center">
              <p className="border-t border-black pt-1 font-bold">
                Receiver Signature with Stamp
              </p>
            </div>

            {/* Far-Right: For Mega Services (Exact aligned with 1st Term & Condition line) */}
                        {/* Far-Right: For Mega Services (Thoda aur upar) */}
            <div className="col-span-3 flex flex-col justify-between text-center">
              <p className="mt-4 font-bold text-[#0f295c]">For Mega Services</p>
              <p className="border-t border-black pt-1 font-bold">
                Authorised Signatory
              </p>
            </div>

          </footer>

        </div>
      </div>
    </main>
  );
}
