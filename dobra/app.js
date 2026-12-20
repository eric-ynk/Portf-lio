"use strict";
const byId = id => document.getElementById(id);
const entries = [];
const drop = byId("drop");
const picker = byId("files");
const notice = byId("notice");
let merging = false;
const imageEntries = () => entries.filter(entry => !/\.txt$/i.test(entry.file.name));

function drawText(pdf, text) {
  const width = pdf.internal.pageSize.getWidth() - 36;
  const bottom = pdf.internal.pageSize.getHeight() - 18;
  let y = 22;
  pdf.setFontSize(11);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const font = "46px Arial, sans-serif";
  const pixelsPerMm = 46 / (11 * 25.4 / 72);
  function write(line, raster) {
    if (y > bottom) {
      pdf.addPage();
      y = 22;
    }
    if (raster && line.trim()) {
      canvas.width = Math.ceil(width * pixelsPerMm);
      canvas.height = 68;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "black";
      ctx.font = font;
      ctx.fillText(line, 0, 48);
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 18, y - 48 / pixelsPerMm, width, 68 / pixelsPerMm);
    } else {
      pdf.text(line, 18, y);
    }
    y += 5.8;
  }
  for (const paragraph of text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n")) {
    if (/^[\x20-\xff]*$/.test(paragraph)) {
      for (const line of pdf.splitTextToSize(paragraph, width)) write(line, false);
    } else {
      ctx.font = font;
      let line = "";
      for (const character of paragraph) {
        if (line && ctx.measureText(line + character).width > width * pixelsPerMm) {
          write(line, true);
          line = "";
        }
        line += character;
      }
      write(line, true);
    }
  }
}

async function convert(file, format) {
  const pdf = new window.jspdf.jsPDF({format, compress: true});
  if (/\.txt$/i.test(file.name)) {
    const bytes = await file.arrayBuffer();
    let text;
    try {
      text = new TextDecoder("utf-8", {fatal: true}).decode(bytes);
    } catch {
      text = new TextDecoder("windows-1252").decode(bytes);
    }
    drawText(pdf, text);
  } else {
    await drawImagePage(pdf, file);
  }
  return pdf.output("blob");
}

async function drawImagePage(pdf, file) {
    const bitmap = await createImageBitmap(file);
    try {
      const width = pdf.internal.pageSize.getWidth() - 24;
      const height = pdf.internal.pageSize.getHeight() - 24;
      const scale = Math.min(width / bitmap.width, height / bitmap.height);
      const w = bitmap.width * scale;
      const h = bitmap.height * scale;
      const resolution = Math.min(1, 300 / 25.4 * scale);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * resolution));
      canvas.height = Math.max(1, Math.round(bitmap.height * resolution));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 12 + (width-w)/2, 12 + (height-h)/2, w, h);
    } finally {
      bitmap.close();
    }
}

byId("merge").onclick = async () => {
  const images = imageEntries();
  if (merging || images.length < 2) return;
  merging = true;
  render();
  let current;
  try {
    const pdf = new window.jspdf.jsPDF({format: byId("size").value, compress: true});
    for (const [index, entry] of images.entries()) {
      current = entry.file;
      notice.textContent = `Preparando página ${index + 1} de ${images.length}…`;
      if (index > 0) pdf.addPage();
      await drawImagePage(pdf, current);
    }
    pdf.save("imagens.pdf");
    notice.textContent = `PDF gerado com ${images.length} páginas.`;
  } catch {
    notice.textContent = "Falha ao juntar as imagens. " + (current ? "Confira o arquivo " + current.name + "." : "Tente novamente.");
  } finally {
    merging = false;
    render();
  }
};

function render() {
  const list = byId("list");
  const images = imageEntries();
  byId("merge-panel").hidden = images.length < 2;
  byId("merge").disabled = merging;
  byId("choose").disabled = merging;
  byId("size").disabled = merging;
  list.replaceChildren();
  byId("count").textContent = entries.length;
  if (!entries.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.append(document.createElement("i"), "Nenhum arquivo adicionado.");
    list.append(empty);
  }
  for (const entry of entries) {
    const row = document.createElement("div");
    row.className = "row";
    const info = document.createElement("div");
    info.className = "info";
    const status = document.createElement("small");
    status.textContent = entry.status;
    const position = images.indexOf(entry);
    if (images.length > 1 && position >= 0) {
      status.textContent = `Página ${position + 1} · ${entry.status}`;
      const order = document.createElement("div");
      order.className = "order";
      for (const step of [-1, 1]) {
        const neighbor = images[position + step];
        const move = document.createElement("button");
        move.className = "remove";
        move.textContent = step < 0 ? "↑" : "↓";
        move.title = "Mover " + entry.file.name + (step < 0 ? " para cima" : " para baixo");
        move.setAttribute("aria-label", move.title);
        move.disabled = !neighbor || merging;
        move.onclick = () => {
          const from = entries.indexOf(entry);
          const to = entries.indexOf(neighbor);
          [entries[from], entries[to]] = [entries[to], entries[from]];
          render();
          const buttons = list.children[to].querySelectorAll(".order button");
          const preferred = buttons[step < 0 ? 0 : 1];
          (preferred.disabled ? buttons[step < 0 ? 1 : 0] : preferred).focus();
          notice.textContent = `${entry.file.name} agora ocupa a página ${position + step + 1}.`;
        };
        order.append(move);
      }
      row.append(order);
    }
    info.append(entry.file.name, status);
    const action = document.createElement(entry.url ? "a" : "button");
    action.className = "action";
    if (entry.url) {
      action.textContent = "Baixar PDF";
      action.href = entry.url;
      action.download = entry.file.name.replace(/\.[^.]+$/, "") + ".pdf";
    } else {
      action.textContent = entry.busy ? "Convertendo…" : "Converter";
      action.disabled = !!entry.busy;
      action.onclick = async () => {
        entry.busy = true;
        const size = byId("size").value;
        render();
        try {
          entry.url = URL.createObjectURL(await convert(entry.file, size));
          entry.status = "PDF pronto · " + (size === "a4" ? "A4" : "Carta");
          notice.textContent = entry.file.name + " convertido.";
        } catch {
          entry.status = "Falha ao ler o arquivo. Confira se ele abre normalmente.";
          notice.textContent = entry.status;
        } finally {
          entry.busy = false;
          render();
        }
      };
    }
    const remove = document.createElement("button");
    remove.className = "remove";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Remover " + entry.file.name);
    remove.disabled = !!entry.busy || merging;
    remove.onclick = () => {
      if (entry.url) URL.revokeObjectURL(entry.url);
      entries.splice(entries.indexOf(entry), 1);
      notice.textContent = "";
      render();
    };
    row.append(info, action, remove);
    list.append(row);
  }
}

function addFiles(files) {
  if (merging) return;
  const rejected = [];
  for (const file of files) {
    if (/\.(jpe?g|jfif|png|webp|txt)$/i.test(file.name)) {
      entries.push({file, status: "Pronto para converter"});
    } else {
      rejected.push(file.name);
    }
  }
  notice.textContent = rejected.length ? "Formato incompatível — " + rejected.join(", ") : "";
  render();
}
byId("choose").onclick = () => picker.click();
picker.onchange = () => { addFiles(picker.files); picker.value = ""; };
drop.ondragover = event => { event.preventDefault(); drop.classList.add("over"); };
drop.ondragleave = () => drop.classList.remove("over");
drop.ondrop = event => {
  event.preventDefault();
  drop.classList.remove("over");
  addFiles(event.dataTransfer.files);
};
render();
