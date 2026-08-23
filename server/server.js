import express from "express";
import cors from "cors";
import puppeteer from "puppeteer";

const app = express();
const port = Number(process.env.PORT || 5000);

app.use(cors({ origin: true }));
app.use(express.json({ limit: "20mb" }));

const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const paragraphs = (value = "") =>
  escapeHtml(value)
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => `<p>${line}</p>`)
    .join("");

function reportHtml(report) {
  const findings = Array.isArray(report.findings) ? report.findings : [];
  const images = Array.isArray(report.images) ? report.images : [];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(report.id || "NimaStruct Report")}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    color: #282828;
    background: #fff;
    font-size: 10pt;
    line-height: 1.45;
  }
  .page {
    position: relative;
    width: 210mm;
    min-height: 297mm;
    padding: 46px 42px 54px;
    page-break-after: always;
  }
  .page:last-child { page-break-after: auto; }
  .border {
    position: absolute;
    inset: 8px;
    border: 0.5px solid #dcdcdc;
    pointer-events: none;
  }
  .header {
    background: #1d4ed8;
    color: white;
    margin: -46px -42px 26px;
    padding: 18px 42px 16px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }
  .brand { font-size: 23px; font-weight: 700; letter-spacing: .2px; }
  .subtitle { font-size: 11px; margin-top: 3px; opacity: .96; }
  .generated { font-size: 9px; text-align: right; }
  .section {
    background: #f0f4f8;
    color: #1e3a8a;
    border-radius: 5px;
    padding: 8px 10px;
    margin: 18px 0 11px;
    font-size: 12px;
    font-weight: 700;
    page-break-after: avoid;
  }
  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px 18px;
  }
  .info-item { padding: 5px 0; border-bottom: 1px solid #e6e8eb; }
  .label {
    display: block;
    color: #6b6b73;
    font-size: 8.5px;
    margin-bottom: 2px;
  }
  .value { font-weight: 600; }
  .finding {
    border: 1px solid #e2e5e9;
    border-radius: 7px;
    padding: 12px;
    margin: 10px 0;
    break-inside: avoid;
  }
  .finding-title { font-size: 11px; font-weight: 700; color: #1e3a8a; margin-bottom: 7px; }
  .meta {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin: 8px 0;
  }
  .meta span { font-size: 9px; }
  .finding p { margin: 5px 0; }
  .photos {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .photo {
    break-inside: avoid;
    border: 1px solid #ddd;
    border-radius: 6px;
    overflow: hidden;
  }
  .photo img {
    display: block;
    width: 100%;
    height: 165px;
    object-fit: cover;
    background: #f6f6f6;
  }
  .photo-caption { padding: 6px 8px; font-size: 8.5px; }
  .report-text p { margin: 0 0 7px; }
  .remarks {
    padding: 10px 12px;
    border-left: 3px solid #1d4ed8;
    background: #f7f9fc;
    color: #4b5563;
    break-inside: avoid;
  }
  .footer {
    position: absolute;
    left: 42px;
    right: 42px;
    bottom: 16px;
    color: #777;
    font-size: 8px;
    display: flex;
    justify-content: space-between;
  }
  .muted { color: #6b6b73; }
  .no-break { break-inside: avoid; }
</style>
</head>
<body>
  <div class="page">
    <div class="border"></div>
    <header class="header">
      <div>
        <div class="brand">NimaStruc</div>
        <div class="subtitle">Professional Structural Audit Report</div>
      </div>
      <div class="generated">Generated: ${escapeHtml(report.generatedAt || "")}</div>
    </header>

    <div class="section">Building Information</div>
    <div class="info-grid no-break">
      <div class="info-item"><span class="label">Building Name</span><span class="value">${escapeHtml(report.building)}</span></div>
      <div class="info-item"><span class="label">Address / Location</span><span class="value">${escapeHtml(report.location)}</span></div>
      <div class="info-item"><span class="label">Building Type</span><span class="value">${escapeHtml(report.buildingType)}</span></div>
      <div class="info-item"><span class="label">Building Age</span><span class="value">${escapeHtml(report.buildingAge)}</span></div>
      <div class="info-item"><span class="label">Owner / Authority</span><span class="value">${escapeHtml(report.owner)}</span></div>
      <div class="info-item"><span class="label">Inspection Date</span><span class="value">${escapeHtml(report.inspectionDate)}</span></div>
      <div class="info-item"><span class="label">Inspection Type</span><span class="value">${escapeHtml(report.inspectionType)}</span></div>
      <div class="info-item"><span class="label">Report ID</span><span class="value">${escapeHtml(report.id)}</span></div>
    </div>

    <div class="section">Inspector Details</div>
    <div class="info-grid no-break">
      <div class="info-item"><span class="label">Engineer</span><span class="value">${escapeHtml(report.inspector)}</span></div>
      <div class="info-item"><span class="label">Licence</span><span class="value">${escapeHtml(report.licence)}</span></div>
      <div class="info-item"><span class="label">Inspection ID</span><span class="value">${escapeHtml(report.inspectionId)}</span></div>
    </div>

    <div class="section">Inspection Summary</div>
    <div class="report-text">${paragraphs(report.summary)}</div>

    <div class="section">Structural Findings &amp; Assessment</div>
    ${findings.length ? findings.map((f, i) => `
      <article class="finding">
        <div class="finding-title">Finding ${i + 1} — ${escapeHtml(f.component)}</div>
        <p><strong>AI preliminary observation (${escapeHtml(f.confidence)} confidence):</strong> ${escapeHtml(f.aiObservation)}</p>
        <p><strong>Engineer-verified finding:</strong> ${escapeHtml(f.verifiedObservation)}</p>
        <div class="meta">
          <span><strong>Defect category:</strong> ${escapeHtml(f.category)}</span>
          <span><strong>Final severity:</strong> ${escapeHtml(f.finalSeverity)}</span>
        </div>
        <p><strong>Recommendation:</strong> ${escapeHtml(f.recommendation)}</p>
        <p><strong>Engineer remarks:</strong> ${escapeHtml(f.remarks)}</p>
      </article>
    `).join("") : `<p class="muted">No verified findings have been recorded.</p>`}

    <div class="footer">
      <span>NimaStruc • Professional Structural Audit Platform</span>
      <span>Page 1</span>
    </div>
  </div>

  ${images.length ? `
  <div class="page">
    <div class="border"></div>
    <div class="section" style="margin-top:0">Inspection Photos</div>
    <div class="photos">
      ${images.map((image, i) => `
        <figure class="photo">
          <img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.label || `Photo ${i + 1}`)}" />
          <figcaption class="photo-caption">
            <strong>${escapeHtml(image.label || `Photo ${i + 1}`)}</strong>
            ${image.component ? ` · ${escapeHtml(image.component)}` : ""}
          </figcaption>
        </figure>
      `).join("")}
    </div>
    <div class="footer">
      <span>NimaStruc • Professional Structural Audit Platform</span>
      <span>Inspection Photos</span>
    </div>
  </div>` : ""}

  <div class="page">
    <div class="border"></div>
    <div class="section" style="margin-top:0">Final Report Summary</div>
    <div class="report-text">${paragraphs(report.conclusion)}</div>

    <div class="section">Remarks</div>
    <div class="remarks">
      This report is generated based on the information and photographs provided during inspection.
      Detailed structural investigation may be required for final engineering recommendations.
    </div>

    <div class="section">AI Disclaimer</div>
    <div class="remarks">
      AI-generated observations are preliminary and require verification by a qualified engineer.
      NimaStruc does not replace professional structural assessment.
    </div>

    <div class="footer">
      <span>NimaStruc • Professional Structural Audit Platform</span>
      <span>Final Summary</span>
    </div>
  </div>
</body>
</html>`;
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.post("/api/reports/pdf", async (req, res) => {
  const { report } = req.body ?? {};
  if (!report) return res.status(400).send("Report payload is required.");

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1240, height: 1754, deviceScaleFactor: 1 });

    await page.setContent(reportHtml(report), { waitUntil: "networkidle0" });
    await page.evaluate(async () => {
      const images = [...document.images];
      await Promise.all(
        images.map(
          (img) =>
            img.complete
              ? Promise.resolve()
              : new Promise((resolve) => {
                  img.addEventListener("load", resolve, { once: true });
                  img.addEventListener("error", resolve, { once: true });
                }),
        ),
      );
    });

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    const building = String(report.building || "Building").replace(/[^\w-]+/g, "-");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${report.id || "NimaStruct"}-${building}-Structural-Audit-Report.pdf"`,
    );
    res.end(pdf);
  } catch (error) {
    console.error("PDF generation failed:", error);
    res.status(500).send("PDF generation failed.");
  } finally {
    if (browser) await browser.close();
  }
});

app.listen(port, () => {
  console.log(`NimaStruc report server listening on http://localhost:${port}`);
});
