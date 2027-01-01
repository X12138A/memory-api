const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

// 内存存储
let memories = [];

app.use(express.json());

// 健康检查
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Memory API is running' });
});

// 获取所有记忆
app.get('/memories', (req, res) => {
  res.json({ memories, total: memories.length });
});

// 添加记忆
app.post('/memories', (req, res) => {
  const { content, type, tags } = req.body;
  const memory = {
    id: Date.now().toString(),
    content,
    type: type || 'general',
    tags: tags || [],
    created_at: new Date().toISOString()
  };
  memories.push(memory);
  res.json({ success: true, memory });
});

// 搜索记忆
app.get('/memories/search', (req, res) => {
  const { q, type } = req.query;
  let results = memories;
  
  if (type) {
    results = results.filter(m => m.type === type);
  }
  
  if (q) {
    results = results.filter(m => m.content.includes(q));
  }
  
  res.json({ memories: results, total: results.length });
});

// 删除记忆
app.delete('/memories/:id', (req, res) => {
  const { id } = req.params;
  memories = memories.filter(m => m.id !== id);
  res.json({ success: true });
});

app.listen(port, () => {
  console.log(`Memory API running on port ${port}`);
});
