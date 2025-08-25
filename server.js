const express = require('express');
const multer  = require('multer');
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'text/plain'
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = mime.extension(file.mimetype) || path.extname(file.originalname).slice(1) || 'bin';
    // gera id curto e seguro
    const id = crypto.randomUUID().slice(0, 10);
    cb(null, `${id}.${ext}`);
  }
});

function fileFilter(req, file, cb) {
  if (ALLOWED_MIME.has(file.mimetype)) cb(null, true);
  else cb(new Error('Tipo de arquivo não permitido.'));
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

app.use(express.static(path.join(__dirname, 'public')));

app.post('/upload', upload.array('files', 10), (req, res) => {
  const files = (req.files || []).map(f => ({
    id: path.basename(f.filename, path.extname(f.filename)),
    originalName: f.originalname,
    mime: f.mimetype,
    size: f.size,
    url: `/file/${f.filename}`
  }));
  res.json({ ok: true, files });
});

app.get('/file/:name', (req, res) => {
  const filename = req.params.name;
  const filepath = path.join(uploadDir, filename);
  if (!filepath.startsWith(uploadDir)) return res.status(400).send('Caminho inválido');
  if (!fs.existsSync(filepath)) return res.status(404).send('Arquivo não encontrado');

  res.sendFile(filepath, {
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline';"
    }
  });
});

app.get('/list', (req, res) => {
  fs.readdir(uploadDir, (err, files) => {
    if (err) return res.json({ ok: true, files: [] });
    const list = files.map(name => ({ name, url: `/file/${name}` }));
    res.json({ ok: true, files: list });
  });
});

app.use((err, req, res, next) => {
  if (err) return res.status(400).json({ ok: false, message: err.message || 'Erro no upload' });
  next();
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});