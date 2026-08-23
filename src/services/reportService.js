/** Report generation service. Keeps PDF logic out of UI components. */

import { getImageUrl } from "@/services/inspectionService";

const MARGIN = 48;

async function loadImageAsDataUrl(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Unable to load image: ${response.status}`);
  }

  const blob = await response.blob();

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;

    reader.readAsDataURL(blob);
  });

  let format = "JPEG";

  if (blob.type === "image/png") {
    format = "PNG";
  } else if (blob.type === "image/webp") {
    format = "WEBP";
  } else if (blob.type === "image/jpeg") {
    format = "JPEG";
  }

  return { dataUrl, format };
}

export async function downloadReportPdf(report) {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({
    unit: "pt",
    format: "a4",
  });

  const width = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  let y = MARGIN;

  const line = (
    text,
    {
      size = 10,
      bold = false,
      gap = 14,
      color = [36, 36, 41],
    } = {},
  ) => {
    doc.setFontSize(size);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setTextColor(...color);

    const wrapped = doc.splitTextToSize(
      String(text ?? "—"),
      width - MARGIN * 2,
    );

    wrapped.forEach((row) => {
      if (y > pageHeight - MARGIN) {
        doc.addPage();
        y = MARGIN;
      }

      doc.text(row, MARGIN, y);
      y += gap;
    });
  };

  // Header
  doc.setFillColor(255, 74, 26);
  doc.rect(0, 0, width, 8, "F");

  y += 12;

  line("NimaStruct", {
    size: 20,
    bold: true,
    gap: 22,
    color: [255, 74, 26],
  });

  line("Structural Inspection & Audit Report", {
    size: 14,
    bold: true,
    gap: 24,
  });

  // 1. Building Details
  line("1. Building Details", {
    size: 12,
    bold: true,
    gap: 18,
  });

  line(`Building: ${report.building}`);
  line(`Location: ${report.location}`);
  line(
    `Type: ${report.buildingType}   |   Age: ${report.buildingAge}`,
  );
  line(`Owner / Authority: ${report.owner}`, {
    gap: 20,
  });

  // 2. Inspection & Inspector Details
  line("2. Inspection & Inspector Details", {
    size: 12,
    bold: true,
    gap: 18,
  });

  line(
    `Report ID: ${report.id}   |   Inspection ID: ${report.inspectionId}`,
  );
  line(`Inspection type: ${report.inspectionType}`);
  line(`Inspection date: ${report.inspectionDate}`);
  line(
    `Engineer: ${report.inspector} (Licence ${report.licence})`,
    {
      gap: 20,
    },
  );

  // 3. Inspection Summary
  line("3. Inspection Summary", {
    size: 12,
    bold: true,
    gap: 18,
  });

  line(report.summary, {
    gap: 20,
  });

  // 4. Findings
  line("4. Findings", {
    size: 12,
    bold: true,
    gap: 18,
  });

  for (const [i, f] of report.findings.entries()) {
    line(`${i + 1}. ${f.component}`, {
      bold: true,
    });

    // Finding image
    if (f.imagePath) {
      try {
        const imageUrl = await getImageUrl(f.imagePath);

        console.log("PDF IMAGE PATH:", f.imagePath);
        console.log("PDF IMAGE URL:", imageUrl);

        if (imageUrl) {
          const {
            dataUrl: imageData,
            format,
          } = await loadImageAsDataUrl(imageUrl);

          const imageWidth = 220;
          const imageHeight = 150;

          if (y + imageHeight > pageHeight - MARGIN) {
            doc.addPage();
            y = MARGIN;
          }

          doc.addImage(
            imageData,
            format,
            MARGIN,
            y,
            imageWidth,
            imageHeight,
          );

          y += imageHeight + 14;
        }
      } catch (error) {
        console.error(
          "Unable to add finding image to PDF:",
          error,
        );

        line("Image could not be loaded.", {
          size: 8,
          color: [107, 107, 115],
        });
      }
    }

    line(
      `AI preliminary observation (${f.confidence} confidence): ${f.aiObservation}`,
    );

    line(
      `Engineer-verified finding: ${f.verifiedObservation}`,
    );

    line(
      `Defect category: ${f.category}   |   Final severity: ${f.finalSeverity}`,
    );

    line(`Recommendation: ${f.recommendation}`);

    line(`Engineer remarks: ${f.remarks}`, {
      gap: 20,
    });
  }

  // 5. Final Report Summary
  line("5. Final Report Summary", {
    size: 12,
    bold: true,
    gap: 18,
  });

  line(report.conclusion, {
    gap: 20,
  });

  // Disclaimer
  line(
    "AI-generated observations are preliminary and require verification by a qualified engineer. NimaStruct does not replace professional structural assessment.",
    {
      size: 8,
      color: [107, 107, 115],
      gap: 12,
    },
  );

  line(`Report generated on ${report.generatedAt}`, {
    size: 8,
    color: [107, 107, 115],
  });

  doc.save(
    `${report.id}-${report.building.replace(/\s+/g, "-")}.pdf`,
  );
}