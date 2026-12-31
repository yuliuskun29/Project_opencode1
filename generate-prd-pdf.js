const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { marked } = require('marked');

const inputMarkdownPath = path.resolve('C:/Users/Admin/.gemini/antigravity/brain/ae0e2a35-707e-4164-a663-7b2bd8a6a78c/prd-rs-laundry.md');
const outputHtmlPath = path.resolve('temp-prd-export.html');
const outputPdfPath = path.resolve('RS_LAUNDRY_Product_Requirement_Document_PRD.pdf');

const markdownContent = fs.readFileSync(inputMarkdownPath, 'utf8');

// Custom renderer to preserve mermaid code blocks
const renderer = new marked.Renderer();
const originalCodeRenderer = renderer.code.bind(renderer);

renderer.code = function(code, infostring, escaped) {
  const lang = (infostring || '').match(/\S*/)[0];
  if (lang === 'mermaid') {
    return `<div class="mermaid">${code}</div>`;
  }
  return originalCodeRenderer(code, infostring, escaped);
};

marked.setOptions({
  renderer: renderer,
  gfm: true,
  breaks: true,
});

const bodyHtml = marked.parse(markdownContent);

const fullHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>RS LAUNDRY - Product Requirement Document (PRD)</title>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"></script>
  <style>
    @page {
      size: A4;
      margin: 18mm 15mm 18mm 15mm;
      @bottom-right {
        content: counter(page);
      }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.6;
      color: #1e293b;
      margin: 0;
      padding: 10px;
    }
    h1 {
      font-size: 19pt;
      color: #0f172a;
      border-bottom: 3px solid #0284c7;
      padding-bottom: 6px;
      margin-top: 0;
      page-break-after: avoid;
    }
    h2 {
      font-size: 14pt;
      color: #0369a1;
      border-bottom: 1.5px solid #cbd5e1;
      padding-bottom: 4px;
      margin-top: 22pt;
      page-break-after: avoid;
    }
    h3 {
      font-size: 11.5pt;
      color: #0f172a;
      margin-top: 15pt;
      page-break-after: avoid;
    }
    h4 {
      font-size: 10.5pt;
      color: #334155;
      margin-top: 12pt;
      page-break-after: avoid;
    }
    p, li {
      color: #334155;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12pt 0;
      font-size: 9.5pt;
      page-break-inside: avoid;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      text-align: left;
    }
    th {
      background-color: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
    }
    tr:nth-child(even) {
      background-color: #f8fafc;
    }
    code {
      font-family: "Consolas", "Courier New", monospace;
      font-size: 9pt;
      background-color: #f1f5f9;
      padding: 1px 4px;
      border-radius: 4px;
      color: #0369a1;
    }
    pre code {
      display: block;
      padding: 8px 12px;
      background-color: #0f172a;
      color: #f8fafc;
      border-radius: 6px;
      overflow-x: auto;
      font-size: 8.5pt;
      line-height: 1.45;
    }
    .mermaid {
      text-align: center;
      margin: 15pt 0;
      background-color: #ffffff;
      padding: 10px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      page-break-inside: avoid;
    }
    .header-box {
      background: linear-gradient(135deg, #0f172a 0%, #0369a1 100%);
      color: white;
      padding: 18px 24px;
      border-radius: 10px;
      margin-bottom: 22pt;
    }
    .header-box h1 {
      color: white;
      border-bottom: 2px solid #38bdf8;
      margin: 0 0 6px 0;
    }
    .header-box p {
      color: #cbd5e1;
      margin: 2px 0;
      font-size: 9.5pt;
    }
  </style>
</head>
<body>
  <div class="header-box">
    <h1>RS LAUNDRY - PRODUCT REQUIREMENT DOCUMENT (PRD)</h1>
    <p><strong>Stack: Next.js (App Router, TypeScript) • Supabase (PostgreSQL) • shadcn/ui • Tailwind CSS</strong></p>
    <p>📍 Alamat: Semangat Dalam, Handil Bakti, Kab Barito Kuala, 70582</p>
    <p>🎨 Desain: Minimalis Modern, Elegan & Responsive</p>
  </div>

  ${bodyHtml}

  <script>
    mermaid.initialize({
      startOnLoad: true,
      theme: 'default',
      securityLevel: 'loose'
    });
  </script>
</body>
</html>`;

fs.writeFileSync(outputHtmlPath, fullHtml, 'utf8');
console.log('PRD HTML generated at:', outputHtmlPath);

// Export to PDF using Edge Headless
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const command = `"${edgePath}" --headless=new --disable-gpu --run-all-compositor-stages-before-draw --virtual-time-budget=6000 --print-to-pdf="${outputPdfPath}" --no-pdf-header-footer "${outputHtmlPath}"`;

console.log('Generating PRD PDF via Edge...');
try {
  execSync(command, { stdio: 'inherit' });
  console.log('PRD PDF generated successfully:', outputPdfPath);
} catch (e) {
  console.error('Failed to export PRD PDF:', e);
}
