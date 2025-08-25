const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('file-input');
const form = document.getElementById('upload-form');
const selectedList = document.getElementById('selected-list');
const statusEl = document.getElementById('status');
const progress = document.getElementById('progress');
const bar = document.getElementById('bar');
const sendBtn = document.getElementById('send-btn');
const grid = document.getElementById('grid');

// helpers
function formatBytes(bytes) {
  const sizes = ['B','KB','MB','GB']; if (bytes === 0) return '0 B';
  const i = Math.floor(Math.log(bytes)/Math.log(1024));
  return (bytes/Math.pow(1024,i)).toFixed(2) + ' ' + sizes[i];
}

function renderSelected(files) {
  selectedList.innerHTML = '';
  [...files].forEach(f => {
    const item = document.createElement('div');
    item.textContent = `• ${f.name} (${formatBytes(f.size)})`;
    selectedList.appendChild(item);
  });
}

// drag & drop
['dragenter','dragover'].forEach(ev =>
  dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('dragover'); })
);
['dragleave','drop'].forEach(ev =>
  dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('dragover'); })
);

dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('drop', e => {
  e.preventDefault();
  if (e.dataTransfer.files.length) {
    fileInput.files = e.dataTransfer.files;
    renderSelected(fileInput.files);
  }
});
fileInput.addEventListener('change', () => renderSelected(fileInput.files));

// envio com progresso
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!fileInput.files.length) return;

  const formData = new FormData();
  [...fileInput.files].forEach(f => formData.append('files', f));

  sendBtn.disabled = true;
  statusEl.textContent = '';
  progress.classList.remove('hidden');
  bar.style.width = '0%';

  try {
    const res = await fetchWithProgress('/upload', {
      method: 'POST',
      body: formData
    }, p => { bar.style.width = `${p}%`; });

    const data = await res.json();
    if (!data.ok) throw new Error(data.message || 'Falha no upload');

    statusEl.textContent = `✅ ${data.files.length} arquivo(s) enviado(s).`;
    fileInput.value = ''; selectedList.innerHTML = '';
    await loadGallery();
  } catch (err) {
    statusEl.textContent = `❌ ${err.message}`;
  } finally {
    sendBtn.disabled = false;
    setTimeout(() => progress.classList.add('hidden'), 400);
  }
});

// implementa fetch com progresso (apenas em uploads grandes o progresso é visível)
async function fetchWithProgress(url, options, onProgress) {
  // XMLHttpRequest ainda é a forma mais simples para progresso de upload
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(options.method || 'GET', url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const p = Math.round((e.loaded / e.total) * 100);
        onProgress(p);
      }
    };
    xhr.onload = () => resolve(new Response(xhr.responseText, { status: xhr.status }));
    xhr.onerror = () => reject(new Error('Erro de rede'));
    xhr.send(options.body);
  });
}

// carrega galeria/lista
async function loadGallery() {
  const res = await fetch('/list');
  const data = await res.json();
  grid.innerHTML = '';
  data.files.forEach(f => {
    const card = document.createElement('div'); card.className = 'card';
    const isImg = /\.(jpg|jpeg|png|gif|webp)$/i.test(f.name);
    const img = document.createElement(isImg ? 'img' : 'div');
    if (isImg) { img.src = f.url; img.alt = f.name; }
    else { img.textContent = '📄'; img.style.fontSize = '64px'; img.style.textAlign = 'center'; img.style.padding = '32px 0'; }
    const meta = document.createElement('div'); meta.className = 'meta';
    meta.innerHTML = `<a href="${f.url}" target="_blank" rel="noopener">Abrir</a> • ${f.name}`;
    card.appendChild(img);
    card.appendChild(meta);
    grid.appendChild(card);
  });
}
loadGallery();