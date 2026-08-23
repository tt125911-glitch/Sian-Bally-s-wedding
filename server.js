const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// 靜態目錄託管：同時支援 public 與根目錄 images
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/images', express.static(path.join(__dirname, 'images')));

// 首頁強制指向 index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 確保目錄存在
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');
if (!fs.existsSync('./data')) fs.mkdirSync('./data');

const DB_FILE = path.join(__dirname, 'data', 'db.json');

// 初始喜帖資料 (完全無任何範例假圖，直接綁定 GitHub images 資料夾)
const initialData = {
  groomName: "林俊賢",
  brideName: "蘇育萱",
  groomFather: "林正榮",
  groomMother: "李蓉蓉",
  brideFather: "蘇文清",
  brideMother: "陳慧敏",
  weddingDate: "2026.10.11",
  entryTime: "11:40 - 11:59",
  startTime: "12:00",
  venueName: "好運來洲際宴展中心",
  venueAddress: "406 臺中市北屯區四民里崇德路三段 833 號",
  venuePhone: "（04）2422-8809",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=好運來洲際宴展中心+406臺中市北屯區崇德路三段833號",
  groomIg: "https://www.instagram.com/jeam19960106?igsh=MXZyb3JuYWQ0czMyYg==",
  brideIg: "https://www.instagram.com/_favor_ni_?igsh=dGFqOThvNTcybTZj",
  coverPhoto: "/images/cover.jpg",
  groomAvatar: "/images/groom.jpg",
  brideAvatar: "/images/bride.jpg",
  gallery: []
};

function getDbData() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function saveDbData(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// 取得喜帖資料：自動抓取 images 資料夾中的所有婚紗照
app.get('/api/wedding-info', (req, res) => {
  const data = getDbData();
  
  // 自動掃描 GitHub images 資料夾
  const imagesDir = path.join(__dirname, 'images');
  if (fs.existsSync(imagesDir)) {
    const files = fs.readdirSync(imagesDir).filter(f => /\.(jpg|jpeg|png|webp|gif)$/i.test(f));
    
    // 過濾出相簿婚紗照（排除封面與頭像）
    const galleryPhotos = files
      .filter(f => !['cover.jpg', 'groom.jpg', 'bride.jpg'].includes(f.toLowerCase()))
      .map(f => `/images/${f}`);

    // 若相簿無手動覆蓋，自動帶入所有 GitHub 上的婚紗照片
    if (!data.gallery || data.gallery.length === 0) {
      data.gallery = galleryPhotos;
    }
  }

  res.json(data);
});

// 後台更新文字資料
app.post('/api/admin/update-text', (req, res) => {
  const currentData = getDbData();
  const updatedData = { ...currentData, ...req.body };
  saveDbData(updatedData);
  res.json({ status: 'success', message: '喜帖資訊更新成功！' });
});

// 後台刪除相簿單張照片
app.post('/api/admin/delete-photo', (req, res) => {
  const { url } = req.body;
  const currentData = getDbData();
  currentData.gallery = (currentData.gallery || []).filter(item => item !== url);
  saveDbData(currentData);
  res.json({ status: 'success', message: '照片已刪除！' });
});

// 後台上傳單張照片
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } });

app.post('/api/admin/upload-single', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: '未選擇檔案' });
  const type = req.body.type;
  const imageUrl = `/uploads/${req.file.filename}`;
  const currentData = getDbData();
  currentData[type] = imageUrl;
  saveDbData(currentData);
  res.json({ status: 'success', imageUrl, message: '圖片上傳成功！' });
});

// 後台批次新增相片
app.post('/api/admin/upload-gallery', upload.array('images', 30), (req, res) => {
  if (!req.files || req.files.length === 0) return res.status(400).json({ error: '未選擇檔案' });
  const newUrls = req.files.map(file => `/uploads/${file.filename}`);
  const currentData = getDbData();
  currentData.gallery = [...(currentData.gallery || []), ...newUrls];
  saveDbData(currentData);
  res.json({ status: 'success', gallery: currentData.gallery, message: '相簿新增成功！' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
