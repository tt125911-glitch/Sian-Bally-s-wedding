const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// 中間件設定
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 靜態檔案託管 (對外開放 public 與 uploads 目錄)
app.use(express.static('public'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 確保 uploads 與 data 目錄存在
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');
if (!fs.existsSync('./data')) fs.mkdirSync('./data');

const DB_FILE = path.join(__dirname, 'data', 'db.json');

// 初始化預設喜帖資料庫內容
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
  mapUrl: "https://maps.app.goo.gl/XYH4wUbVkyzEb3fM8?g_st=ic",
  groomIg: "https://www.instagram.com/jeam19960106?igsh=MXZyb3JuYWQ0czMyYg==",
  brideIg: "https://www.instagram.com/_favor_ni_?igsh=dGFqOThvNTcybTZj",
  coverPhoto: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80",
  groomAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
  brideAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
  gallery: [
    "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=500&q=80"
  ]
};

// 讀取資料庫
function getDbData() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

// 寫入資料庫
function saveDbData(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Multer 圖片上傳配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1E9)}${ext}`);
  }
});
const upload = multer({ storage });

// API 1: 賓客取得喜帖最新資料 (GET)
app.get('/api/wedding-info', (req, res) => {
  res.json(getDbData());
});

// API 2: 後台更新喜帖文字資訊 (POST)
app.post('/api/admin/update-text', (req, res) => {
  const currentData = getDbData();
  const updatedData = { ...currentData, ...req.body };
  saveDbData(updatedData);
  res.json({ status: 'success', message: '喜帖文字資訊更新成功！' });
});

// API 3: 後台單圖上傳 (主視覺 / 大頭貼) (POST)
app.post('/api/admin/upload-single', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: '未上傳檔案' });
  const type = req.body.type; // 'coverPhoto', 'groomAvatar', 'brideAvatar'
  const imageUrl = `/uploads/${req.file.filename}`;
  
  const currentData = getDbData();
  currentData[type] = imageUrl;
  saveDbData(currentData);

  res.json({ status: 'success', imageUrl, message: `${type} 上傳成功！` });
});

// API 4: 後台多圖批次上傳 (婚紗藝廊) (POST)
app.post('/api/admin/upload-gallery', upload.array('images', 20), (req, res) => {
  if (!req.files || req.files.length === 0) return res.status(400).json({ error: '未上傳檔案' });
  
  const newUrls = req.files.map(file => `/uploads/${file.filename}`);
  const currentData = getDbData();
  currentData.gallery = [...(currentData.gallery || []), ...newUrls];
  saveDbData(currentData);

  res.json({ status: 'success', gallery: currentData.gallery, message: '婚紗照新增成功！' });
});

// 啟動 Node.js 伺服器
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});