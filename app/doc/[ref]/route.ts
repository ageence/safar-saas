import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

function escapeAttr(val: string): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  const decodedRef = decodeURIComponent(ref || "").trim();

  const doc = decodedRef
    ? await prisma.officialDocument.findUnique({
        where: { reference: decodedRef },
      })
    : null;

  if (!doc) {
    const notFoundHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Document introuvable — SAFAR.PRO</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; background:#f1f5f9; font-family:Arial,sans-serif; padding:20px; color:#0f172a; }
    .card { max-width:440px; width:100%; background:#fff; border-radius:20px; padding:32px; text-align:center; box-shadow:0 15px 40px rgba(15,23,42,0.08); border:1px solid #e2e8f0; }
    h1 { margin:0 0 10px; font-size:20px; }
    p { margin:6px 0; font-size:13px; color:#64748b; line-height:1.6; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Document introuvable / الوثيقة غير موجودة</h1>
    <p>Ce lien n'existe pas ou a expiré. Veuillez contacter votre agence de voyage.</p>
    <p dir="rtl">هذا الرابط غير موجود أو منتهي الصلاحية. يرجى التواصل مع وكالة السياحة.</p>
  </div>
</body>
</html>`;
    return new Response(notFoundHtml, {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const isAr = doc.pdfLang === "ar";
  const isEn = doc.pdfLang === "en";
  const downloadLabel = isAr
    ? "تحميل ملف PDF"
    : isEn
    ? "Download PDF"
    : "Télécharger PDF";
  const downloadingLabel = isAr
    ? "جاري التحميل..."
    : isEn
    ? "Generating..."
    : "Création PDF...";
  const printLabel = isAr ? "طباعة" : isEn ? "Print" : "Imprimer";
  const verifiedLabel = isAr
    ? "وثيقة رسمية موثقة"
    : isEn
    ? "Verified Official Document"
    : "Document Officiel Vérifié";

  const cleanFileName = `${doc.reference}-${doc.clientName || "Client"}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);

  const injectedHead = `
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    @media screen {
      body {
        background: #e2e8f0 !important;
        padding: 0 12px 36px 12px !important;
      }
      .safar-pub-bar {
        position: sticky;
        top: 0;
        z-index: 999;
        margin: 0 -12px 18px -12px;
        background: #0f172a;
        color: #ffffff;
        padding: 12px 16px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        box-shadow: 0 4px 20px rgba(15, 23, 42, 0.25);
        font-family: Arial, Helvetica, sans-serif;
      }
      .safar-pub-meta {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .safar-pub-badge {
        font-size: 11px;
        font-weight: 800;
        color: #38bdf8;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .safar-pub-ref {
        font-family: "Courier New", monospace;
        font-size: 13px;
        font-weight: 900;
        color: #ffffff;
      }
      .safar-pub-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .safar-btn {
        border: none;
        border-radius: 10px;
        padding: 10px 16px;
        font-weight: 800;
        font-size: 13px;
        cursor: pointer;
        font-family: Arial, Helvetica, sans-serif;
      }
      .safar-btn-pdf {
        background: #10b981;
        color: #020617;
      }
      .safar-btn-pdf:hover { background: #34d399; }
      .safar-btn-pdf:disabled { opacity: 0.65; cursor: wait; }
      .safar-btn-print {
        background: #fbbf24;
        color: #020617;
      }
      .safar-btn-print:hover { background: #fcd34d; }
      #safar-pdf-sheet {
        max-width: 820px;
        margin: 0 auto;
        background: #ffffff;
        padding: 28px;
        border-radius: 14px;
        box-shadow: 0 18px 45px rgba(15, 23, 42, 0.14);
        overflow-x: auto;
      }
      @media (max-width: 640px) {
        #safar-pdf-sheet { padding: 16px; border-radius: 10px; }
        .info-grid { grid-template-columns: 1fr !important; }
        .dates-bar { grid-template-columns: repeat(2, 1fr) !important; }
        .finance-strip { grid-template-columns: 1fr !important; }
        .top-banner { flex-direction: column !important; }
      }
    }
    @media print {
      .safar-pub-bar { display: none !important; }
      body { background: #ffffff !important; padding: 0 !important; }
      #safar-pdf-sheet {
        max-width: none !important;
        margin: 0 !important;
        padding: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
      }
    }
  </style>
</head>`;

  const toolbarHtml = `
  <div class="safar-pub-bar" data-html2canvas-ignore="true">
    <div class="safar-pub-meta">
      <span class="safar-pub-badge">${escapeAttr(verifiedLabel)}</span>
      <span class="safar-pub-ref" dir="ltr">${escapeAttr(doc.reference)}</span>
    </div>
    <div class="safar-pub-actions">
      <button id="safar-dl-pdf-btn" type="button" class="safar-btn safar-btn-pdf">${escapeAttr(downloadLabel)}</button>
      <button type="button" class="safar-btn safar-btn-print" onclick="window.print()">${escapeAttr(printLabel)}</button>
    </div>
  </div>
  <div id="safar-pdf-sheet">`;

  const downloadScript = `
  </div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" defer></script>
  <script>
    (function () {
      var btn = document.getElementById("safar-dl-pdf-btn");
      if (!btn) return;
      var defaultTxt = ${JSON.stringify(downloadLabel)};
      var busyTxt = ${JSON.stringify(downloadingLabel)};
      var fileName = ${JSON.stringify(`${cleanFileName || doc.reference}.pdf`)};

      btn.addEventListener("click", function () {
        if (!window.html2pdf) {
          window.print();
          return;
        }
        btn.disabled = true;
        btn.textContent = busyTxt;
        var sheet = document.getElementById("safar-pdf-sheet");
        window.html2pdf()
          .set({
            margin: [8, 8, 8, 8],
            filename: fileName,
            image: { type: "jpeg", quality: 0.96 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
          })
          .from(sheet)
          .save()
          .then(function () {
            btn.disabled = false;
            btn.textContent = defaultTxt;
          })
          .catch(function () {
            btn.disabled = false;
            btn.textContent = defaultTxt;
            window.print();
          });
      });
    })();
  </script>
</body>`;

  let outputHtml = doc.htmlContent;
  outputHtml = outputHtml.replace(/<\/head>/i, injectedHead);
  outputHtml = outputHtml.replace(/<body([^>]*)>/i, `<body$1>${toolbarHtml}`);
  outputHtml = outputHtml.replace(/<\/body>/i, downloadScript);

  return new Response(outputHtml, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}