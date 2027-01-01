const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

// 内存存储
let memories = [];

app.use(express.json());

// 根路径 - 状态检查
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Memory API is running' });
});

// 提供管理界面
app.get('/admin', (req, res) => {
  res.sendFile(__dirname + '/admin.html');
});

// 获取所有记忆
app.get('/memories', (req, res) => {
  res.json({ 
    success: true, 
    memories: memories,
    count: memories.length 
  });
});

// 添加新记忆
app.post('/memories', (req, res) => {
  const { content, type, tags } = req.body;
  
  if (!content) {
    return res.status(400).json({ success: false, error: 'Content is required' });
  }

  const memory = {
    id: Date.now().toString(),
    content,
    type: type || 'daily',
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
  
  if (q) {
    const keyword = q.toLowerCase();
    results = results.filter(m => 
      m.content.toLowerCase().includes(keyword) ||
      (m.tags && m.tags.some(tag => tag.toLowerCase().includes(keyword)))
    );
  }
  
  if (type) {
    results = results.filter(m => m.type === type);
  }
  
  res.json({ 
    success: true, 
    memories: results,
    count: results.length 
  });
});

// 编辑记忆
app.put('/memories/:id', (req, res) => {
  const { id } = req.params;
  const { content } = req.body;
  
  if (!content) {
    return res.status(400).json({ success: false, error: 'Content is required' });
  }
  
  const index = memories.findIndex(m => m.id === id);
  
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Memory not found' });
  }
  
  memories[index].content = content;
  memories[index].updated_at = new Date().toISOString();
  
  res.json({ success: true, memory: memories[index] });
});

// 删除记忆
app.delete('/memories/:id', (req, res) => {
  const { id } = req.params;
  
  const index = memories.findIndex(m => m.id === id);
  
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Memory not found' });
  }
  
  const deleted = memories.splice(index, 1)[0];
  
  res.json({ success: true, deleted });
});

app.listen(port, () => {
  console.log(`Memory API server running on port ${port}`);
});
