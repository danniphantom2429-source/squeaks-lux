const pdfInput = document.querySelector('#pdfInput');
const pdfInfo = document.querySelector('#pdfInfo');
const proof = document.querySelector('#proof');
const canvas = document.querySelector('#proofPage');
const previous = document.querySelector('#prevPdf');
const next = document.querySelector('#nextPdf');
let generation = 0;
let task;
let documentPdf;
let pageNumber = 1;
let drawing = 0;

async function showPage(number) {
  const draw = ++drawing;
  pageNumber = number;
  previous.disabled = number <= 1;
  next.disabled = number >= documentPdf.numPages;
  document.querySelector('#proofLabel').textContent = number + ' de ' + documentPdf.numPages;
  canvas.hidden = true;
  try {
    const page = await documentPdf.getPage(number);
    if (draw !== drawing) return;
    const natural = page.getViewport({scale:1});
    const viewport = page.getViewport({scale:620 / Math.max(natural.width, natural.height)});
    const buffer = document.createElement('canvas');
    buffer.width = Math.ceil(viewport.width);
    buffer.height = Math.ceil(viewport.height);
    await page.render({canvasContext:buffer.getContext('2d'), viewport}).promise;
    if (draw !== drawing) return;
    canvas.width = buffer.width;
    canvas.height = buffer.height;
    canvas.getContext('2d').drawImage(buffer, 0, 0);
    canvas.hidden = false;
  } catch {
    if (draw === drawing) pdfInfo.textContent = 'Se contaron las páginas. Abre el PDF en tu dispositivo para revisar esta página.';
  }
}
previous.onclick = () => showPage(pageNumber - 1);
next.onclick = () => showPage(pageNumber + 1);
pdfInput.onchange = async () => {
  const version = ++generation;
  ++drawing;
  proof.hidden = true;
  documentPdf = null;
  if (task) task.destroy().catch(() => {});
  task = null;
  form.elements.pages.value = '';
  form.elements.range.value = '';
  render();
  const file = pdfInput.files[0];
  pdfInfo.textContent = file ? 'Revisando el PDF en tu dispositivo…' : 'Elige un PDF o escribe la cantidad de páginas.';
  if (!file) return;
  try {
    const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
    const data = new Uint8Array(await file.arrayBuffer());
    if (version !== generation) return;
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
    task = pdfjs.getDocument({data, isEvalSupported:false});
    const pdf = await task.promise;
    if (version !== generation) return;
    if (pdf.numPages > 9999) throw new Error('Demasiadas páginas');
    documentPdf = pdf;
    form.elements.pages.value = pdf.numPages;
    render();
    pdfInfo.textContent = file.name + ' · ' + pdf.numPages + (pdf.numPages === 1 ? ' página' : ' páginas');
    proof.hidden = false;
    await showPage(1);
  } catch {
    if (version === generation) pdfInfo.textContent = 'No pudimos leer el PDF. Revisa si pide contraseña o escribe las páginas manualmente (hasta 9999).';
  }
};
