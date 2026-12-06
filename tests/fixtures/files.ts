import sharp from "sharp";

/** Solid-colour raster in the requested format. */
export async function makeImage(format: "jpeg" | "png" | "webp", width = 300, height = 200) {
  return sharp({ create: { width, height, channels: 3, background: { r: 200, g: 60, b: 40 } } })
    .toFormat(format)
    .toBuffer();
}

/** JPEG with EXIF orientation=6 (rotate 90° CW) plus GPS-like EXIF data. */
export async function makeRotatedJpegWithExif() {
  return sharp({ create: { width: 400, height: 100, channels: 3, background: "#336699" } })
    .jpeg()
    .withExif({ IFD0: { Artist: "Secret Person" }, IFD3: { GPSLatitudeRef: "N" } })
    .withMetadata({ orientation: 6 })
    .toBuffer();
}

/** Minimal one-page PDF (400x400pt) with a red rectangle. */
export function makePdf(): Buffer {
  const content = "1 0 0 rg 50 50 200 100 re f";
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400] /Contents 4 0 R >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => (out += `${String(o).padStart(10, "0")} 00000 n \n`));
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

export const SIMPLE_SVG = `<?xml version="1.0"?>
<!-- exported by a design tool -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="100" height="50">
  <style>.a{fill:#e85d3a}</style>
  <rect class="a" width="100" height="50"/>
</svg>`;

export const MALICIOUS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10" onload="alert(1)">
  <script>alert(document.cookie)</script>
  <style>@import url(https://evil.example/x.css); .b{fill:url(https://evil.example/p.svg#x)}</style>
  <foreignObject><iframe src="https://evil.example"></iframe></foreignObject>
  <image href="file:///etc/passwd" width="10" height="10"/>
  <image xlink:href="https://evil.example/track.png" width="10" height="10"/>
  <a href="javascript:alert(1)"><rect width="5" height="5" fill="url(#grad)"/></a>
  <rect width="5" height="5" style="fill:url('http://evil.example/a')"/>
  <use href="#ok"/>
</svg>`;
