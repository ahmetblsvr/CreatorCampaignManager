import { useState } from "react";
import { useBusiness } from "../context/useBusiness";
import "./Invoices.css";

function getInvoiceBadge(status) {
  if (status === "Ödendi") return "badge-success";
  if (status === "Gönderildi") return "badge-info";
  return "badge-warning";
}

function Invoices() {
  const {
    invoices,
    customers,
    projects,
    settings,
    isAdmin,
    formatCurrency,
    addInvoice,
    updateInvoiceStatus,
    convertQuoteToInvoice,
    deleteInvoice,
    requestConfirm
  } = useBusiness();

  const [type, setType] = useState("invoice");
  const [customerId, setCustomerId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [issueDate, setIssueDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().slice(0, 10);
  });
  const [taxRate, setTaxRate] = useState("20");
  const [notes, setNotes] = useState("Ödeme vadesi fatura tarihinden itibaren 15 gündür.");
  const [items, setItems] = useState([
    { description: "", qty: 1, unitPrice: "" }
  ]);
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  function updateLine(index, field, value) {
    setItems(prev =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  }

  function addLine() {
    setItems(prev => [...prev, { description: "", qty: 1, unitPrice: "" }]);
  }

  function removeLine(index) {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, i) => i !== index));
  }

  const subtotal = items.reduce(
    (sum, it) => sum + Number(it.qty || 0) * Number(it.unitPrice || 0),
    0
  );
  const taxAmount = Math.round((subtotal * Number(taxRate || 0)) / 100);
  const grandTotal = subtotal + taxAmount;

  async function handleCreate(e) {
    e.preventDefault();
    const customer = customers.find(c => String(c.id) === String(customerId));
    const validItems = items
      .filter(it => it.description.trim() && Number(it.unitPrice) > 0)
      .map(it => ({
        description: it.description.trim(),
        qty: Math.max(1, Number(it.qty || 1)),
        unitPrice: Number(it.unitPrice)
      }));

    if (!customer || validItems.length === 0) {
      setError("Lütfen müşteri seçin ve en az bir geçerli hizmet/ürün kalemi girin.");
      return;
    }

    const project = projects.find(p => String(p.id) === String(projectId));
    setError("");
    const created = await addInvoice({
      type,
      customerId: customer.id,
      customerName: `${customer.name} - ${customer.company}`,
      projectId: project ? project.id : null,
      projectName: project ? project.name : "",
      issueDate,
      dueDate,
      taxRate: Number(taxRate),
      status: "Taslak",
      items: validItems,
      notes
    });

    setItems([{ description: "", qty: 1, unitPrice: "" }]);
    setProjectId("");
    setBanner(`${created.invoiceNumber} numaralı belge oluşturuldu.`);
    setTimeout(() => setBanner(""), 3000);
  }

  async function handleStatusChange(inv, nextStatus) {
    await updateInvoiceStatus(inv, nextStatus);
    if (nextStatus === "Ödendi" && inv.status !== "Ödendi") {
      setBanner(
        `${inv.invoiceNumber} ödendi olarak işaretlendi ve Gelir-Gider tablosuna otomatik eklendi.`
      );
      setTimeout(() => setBanner(""), 4000);
    }
  }

  return (
    <div className="invoices-page">
      <div className="panel-card no-print">
        <div className="panel-header">
          <div>
            <h3>Yeni Fatura veya Teklif Oluştur</h3>
            <p className="panel-subtitle">
              KDV otomatik hesaplanır; &ldquo;Ödendi&rdquo; işaretlenen faturalar Gelir olarak işlenir.
            </p>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}
        {banner && <div className="form-success">{banner}</div>}

        <form className="invoice-form" onSubmit={handleCreate}>
          <div className="invoice-meta-grid">
            <select value={type} onChange={e => setType(e.target.value)}>
              <option value="invoice">Fatura (INV)</option>
              <option value="quote">Teklif (TKL)</option>
            </select>

            <select
              value={customerId}
              onChange={e => setCustomerId(e.target.value)}
            >
              <option value="">Müşteri seçin *</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} - {c.company}
                </option>
              ))}
            </select>

            <select
              value={projectId}
              onChange={e => setProjectId(e.target.value)}
            >
              <option value="">İlgili proje (opsiyonel)</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={issueDate}
              onChange={e => setIssueDate(e.target.value)}
              aria-label="Belge tarihi"
            />

            <input
              type="date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              aria-label="Vade tarihi"
            />

            <select value={taxRate} onChange={e => setTaxRate(e.target.value)}>
              <option value="20">KDV %20</option>
              <option value="10">KDV %10</option>
              <option value="0">KDV %0 (Muaf)</option>
            </select>
          </div>

          <div className="invoice-lines">
            <div className="invoice-lines-header">
              <strong>Hizmet / Ürün Kalemleri</strong>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={addLine}
              >
                + Kalem Ekle
              </button>
            </div>

            {items.map((line, index) => (
              <div className="invoice-line-row" key={index}>
                <input
                  type="text"
                  placeholder="Hizmet / ürün açıklaması *"
                  value={line.description}
                  onChange={e => updateLine(index, "description", e.target.value)}
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Adet"
                  value={line.qty}
                  onChange={e => updateLine(index, "qty", e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Birim fiyat"
                  value={line.unitPrice}
                  onChange={e => updateLine(index, "unitPrice", e.target.value)}
                />
                <div className="line-total">
                  {formatCurrency(
                    Number(line.qty || 0) * Number(line.unitPrice || 0)
                  )}
                </div>
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  disabled={items.length <= 1}
                  onClick={() => removeLine(index)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div className="invoice-bottom">
            <textarea
              rows={2}
              placeholder="Fatura / teklif notları (IBAN, geçerlilik süresi vb.)"
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />

            <div className="invoice-totals">
              <div>
                <span>Ara Toplam</span>
                <strong>{formatCurrency(subtotal)}</strong>
              </div>
              <div>
                <span>KDV (%{taxRate})</span>
                <strong>{formatCurrency(taxAmount)}</strong>
              </div>
              <div className="invoice-grand-total">
                <span>Genel Toplam</span>
                <strong>{formatCurrency(grandTotal)}</strong>
              </div>
              <button type="submit">Belgeyi Kaydet</button>
            </div>
          </div>
        </form>
      </div>

      <div className="panel-card no-print">
        <div className="panel-header">
          <div>
            <h3>Faturalar ve Teklifler ({invoices.length})</h3>
            <p className="panel-subtitle">
              PDF önizleme üzerinden yazdırabilir veya PDF olarak kaydedebilirsiniz.
            </p>
          </div>
        </div>

        {invoices.length === 0 ? (
          <div className="empty-state">Henüz fatura veya teklif oluşturulmadı.</div>
        ) : (
          <div className="invoice-list">
            {invoices.map(inv => (
              <div className="invoice-row" key={inv.id}>
                <div className="invoice-row-info">
                  <div className="finance-title-row">
                    <h4>{inv.invoiceNumber}</h4>
                    <span className="badge badge-neutral">
                      {inv.type === "quote" ? "Teklif" : "Fatura"}
                    </span>
                    <span className={`badge ${getInvoiceBadge(inv.status)}`}>
                      {inv.status}
                    </span>
                  </div>
                  <div className="finance-meta">
                    <span>👤 {inv.customerName}</span>
                    {inv.projectName && <span>📁 {inv.projectName}</span>}
                    <span>📅 Tarih: {inv.issueDate}</span>
                    {inv.dueDate && <span>⏳ Vade: {inv.dueDate}</span>}
                  </div>
                </div>

                <div className="invoice-row-actions">
                  <strong>{formatCurrency(inv.total)}</strong>

                  <select
                    value={inv.status}
                    onChange={e => handleStatusChange(inv, e.target.value)}
                    aria-label={`${inv.invoiceNumber} durumu`}
                  >
                    <option value="Taslak">Taslak</option>
                    <option value="Gönderildi">Gönderildi</option>
                    <option value="Ödendi">Ödendi</option>
                  </select>

                  {inv.type === "quote" && (
                    <button
                      type="button"
                      className="btn-success btn-sm"
                      onClick={() => convertQuoteToInvoice(inv)}
                    >
                      Faturaya Dönüştür
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setPreviewInvoice(inv)}
                  >
                    🖨 PDF Önizle
                  </button>

                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    disabled={!isAdmin}
                    onClick={() =>
                      requestConfirm(
                        "Belgeyi Sil",
                        `${inv.invoiceNumber} numaralı belgeyi silmek istediğinize emin misiniz?`,
                        () => deleteInvoice(inv.id)
                      )
                    }
                  >
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {previewInvoice && (
        <div
          className="modal-backdrop print-modal-backdrop"
          onClick={() => setPreviewInvoice(null)}
        >
          <div
            className="modal-card invoice-print-sheet"
            onClick={e => e.stopPropagation()}
          >
            <div className="print-toolbar no-print">
              <button type="button" onClick={() => window.print()}>
                🖨 Yazdır / PDF Olarak Kaydet
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPreviewInvoice(null)}
              >
                Kapat ✕
              </button>
            </div>

            <div className="sheet-header">
              <div>
                <h2>{settings.companyName || "BizManager Studio"}</h2>
                <p>{settings.companyAddress}</p>
                {settings.taxNumber && <p>VKN: {settings.taxNumber}</p>}
              </div>
              <div style={{ textAlign: "right" }}>
                <h3>
                  {previewInvoice.type === "quote" ? "FİYAT TEKLİFİ" : "FATURA"}
                </h3>
                <p>
                  <strong>No:</strong> {previewInvoice.invoiceNumber}
                </p>
                <p>
                  <strong>Tarih:</strong> {previewInvoice.issueDate}
                </p>
                {previewInvoice.dueDate && (
                  <p>
                    <strong>Vade:</strong> {previewInvoice.dueDate}
                  </p>
                )}
              </div>
            </div>

            <div className="sheet-billto">
              <strong>Sayın / Müşteri:</strong>
              <div>{previewInvoice.customerName}</div>
              {previewInvoice.projectName && (
                <div>Proje: {previewInvoice.projectName}</div>
              )}
            </div>

            <div className="table-wrap">
              <table className="sheet-table">
                <thead>
                  <tr>
                    <th>Açıklama</th>
                    <th style={{ textAlign: "right" }}>Adet</th>
                    <th style={{ textAlign: "right" }}>Birim Fiyat</th>
                    <th style={{ textAlign: "right" }}>Tutar</th>
                  </tr>
                </thead>
                <tbody>
                  {(previewInvoice.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td>{it.description}</td>
                      <td style={{ textAlign: "right" }}>{it.qty}</td>
                      <td style={{ textAlign: "right" }}>
                        {formatCurrency(it.unitPrice)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {formatCurrency(Number(it.qty) * Number(it.unitPrice))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sheet-summary">
              <div>
                <span>Ara Toplam:</span>
                <strong>{formatCurrency(previewInvoice.subtotal)}</strong>
              </div>
              <div>
                <span>KDV (%{previewInvoice.taxRate}):</span>
                <strong>{formatCurrency(previewInvoice.taxAmount)}</strong>
              </div>
              <div className="sheet-total">
                <span>GENEL TOPLAM:</span>
                <strong>{formatCurrency(previewInvoice.total)}</strong>
              </div>
            </div>

            {previewInvoice.notes && (
              <div className="sheet-notes">
                <strong>Notlar:</strong> {previewInvoice.notes}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Invoices;
