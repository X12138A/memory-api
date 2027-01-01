const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static('public'));

// 启用CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

const MEMORIES_FILE = path.join(__dirname, 'memories.json');

// 初始化memories.json
if (!fs.existsSync(MEMORIES_FILE)) {
  fs.writeFileSync(MEMORIES_FILE, JSON.stringify([]));
}

// 读取记忆
function readMemories() {
  const data = fs.readFileSync(MEMORIES_FILE, 'utf8');
  return JSON.parse(data);
}

// 写入记忆
function writeMemories(memories) {
  fs.writeFileSync(MEMORIES_FILE, JSON.stringify(memories, null, 2));
}

// 根路径
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: '记忆库API运行中' });
});

// 获取所有记忆
app.get('/memories', (req, res) => {
  const memories = readMemories();
  res.json({ success: true, memories });
});

// 搜索记忆
app.get('/memories/search', (req, res) => {
  const { q, type } = req.query;
  let memories = readMemories();
  
  if (type) {
    memories = memories.filter(m => m.type === type);
  }
  
  if (q) {
    const query = q.toLowerCase();
    memories = memories.filter(m => 
      m.content.toLowerCase().includes(query) ||
      (m.tags && m.tags.some(tag => tag.toLowerCase().includes(query)))
    );
  }
  
  res.json({ success: true, memories });
});

// 存储记忆（自动替换用户和助手为真实姓名）
app.post('/memories', (req, res) => {
  const { content, type, tags } = req.body;
  
  // 自动替换用户和助手为真实姓名
  let processedContent = content;
  processedContent = processedContent.replace(/用户/g, '肖雨欣');
  processedContent = processedContent.replace(/助手/g, '叙野');
  
  const memories = readMemories();
  const newMemory = {
    id: Date.now().toString(),
    content: processedContent,
    type: type || 'daily',
    tags: tags || [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  
  memories.push(newMemory);
  writeMemories(memories);
  
  res.json({ success: true, memory: newMemory });
});

// 编辑记忆（自动替换用户和助手为真实姓名）
app.put('/memories/:id', (req, res) => {
  const { id } = req.params;
  const { content } = req.body;
  
  // 自动替换用户和助手为真实姓名
  let processedContent = content;
  processedContent = processedContent.replace(/用户/g, '肖雨欣');
  processedContent = processedContent.replace(/助手/g, '叙野');
  
  const memories = readMemories();
  const index = memories.findIndex(m => m.id === id);
  
  if (index === -1) {
    return res.status(404).json({ success: false, error: '记忆不存在' });
  }
  
  memories[index].content = processedContent;
  memories[index].updated_at = new Date().toISOString();
  writeMemories(memories);
  
  res.json({ success: true, memory: memories[index] });
});

// 删除记忆
app.delete('/memories/:id', (req, res) => {
  const { id } = req.params;
  let memories = readMemories();
  const originalLength = memories.length;
  
  memories = memories.filter(m => m.id !== id);
  
  if (memories.length === originalLength) {
    return res.status(404).json({ success: false, error: '记忆不存在' });
  }
  
  writeMemories(memories);
  res.json({ success: true, message: '删除成功' });
});

// 管理界面
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`记忆库API运行在端口 ${PORT}`);
});
