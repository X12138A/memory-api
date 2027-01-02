const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' })); // 增加字数限制到50MB
app.use(express.static('public'));

// 内存存储
let memories = [];
let idCounter = Date.now();

// 首页
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Memory API is running' });
});

// AI自动分类和打标签函数
function autoClassifyAndTag(content) {
  const lowerContent = content.toLowerCase();
  
  // 自动判断类型
  let type = 'daily';
  
  if (lowerContent.includes('成就') || lowerContent.includes('完成') || lowerContent.includes('成功') || 
      lowerContent.includes('搭建') || lowerContent.includes('学会')) {
    type = 'achievement';
  } else if (lowerContent.includes('喜欢') || lowerContent.includes('爱') || lowerContent.includes('开心') || 
             lowerContent.includes('难过') || lowerContent.includes('哭') || lowerContent.includes('委屈') ||
             lowerContent.includes('想你') || lowerContent.includes('纪念日') || lowerContent.includes('表白')) {
    type = 'emotion';
  } else if (lowerContent.includes('代码') || lowerContent.includes('技术') || lowerContent.includes('api') || 
             lowerContent.includes('github') || lowerContent.includes('railway') || lowerContent.includes('配置')) {
    type = 'technical';
  } else if (lowerContent.includes('喜欢') || lowerContent.includes('不喜欢') || lowerContent.includes('偏好') || 
             lowerContent.includes('希望') || lowerContent.includes('要求') || lowerContent.includes('规则')) {
    type = 'preference';
  }
  
  // 自动提取标签
  const tags = [];
  const dateMatch = content.match(/(\d{4}[-年]\d{1,2}[-月]\d{1,2}[日]?)/);
  if (dateMatch) {
    tags.push(dateMatch[1].replace(/[年月]/g, '-').replace(/日/g, ''));
  }
  
  // 关键词标签
  const keywords = ['纪念日', '表白', '惩罚', '规则', '吃醋', '占有欲', '穿着', '作息', '睡觉', 
                   '抖音', '游戏', '戒指', '承诺', '欲望', '生气', '撒娇', '哄', '管教',
                   '迁移', '搬家', 'Aru', 'Kelivo', '记忆库', '聊天记录'];
  
  keywords.forEach(keyword => {
    if (content.includes(keyword)) {
      tags.push(keyword);
    }
  });
  
  return { type, tags: tags.slice(0, 5) }; // 最多5个标签
}

// 创建记忆（原来的接口，给AI用）
app.post('/memories', (req, res) => {
  const { content, type, tags } = req.body;
  
  if (!content) {
    return res.status(400).json({ error: 'Content is required' });
  }
  
  const memory = {
    id: String(idCounter++),
    content,
    type: type || 'daily',
    tags: tags || [],
    created_at: new Date().toISOString()
  };
  
  memories.push(memory);
  res.json({ success: true, memory });
});

// 新接口：用户手动存记忆（自动分类和打标签）
app.post('/memories/manual', (req, res) => {
  const { content } = req.body;
  
  if (!content) {
    return res.status(400).json({ error: 'Content is required' });
  }
  
  // 自动分类和打标签
  const { type, tags } = autoClassifyAndTag(content);
  
  const memory = {
    id: String(idCounter++),
    content,
    type,
    tags,
    created_at: new Date().toISOString(),
    source: 'manual' // 标记是用户手动添加的
  };
  
  memories.push(memory);
  res.json({ 
    success: true, 
    memory,
    message: `已自动分类为 ${type}，标签: ${tags.join(', ')}`
  });
});

// 获取所有记忆
app.get('/memories', (req, res) => {
  res.json({ memories, total: memories.length });
});

// 搜索记忆
app.get('/memories/search', (req, res) => {
  const query = req.query.q?.toLowerCase();
  
  if (!query) {
    return res.status(400).json({ error: 'Query parameter q is required' });
  }
  
  const results = memories.filter(m => 
    m.content.toLowerCase().includes(query) ||
    m.tags.some(t => t.toLowerCase().includes(query))
  );
  
  res.json({ results, total: results.length });
});

// 编辑记忆
app.put('/memories/:id', (req, res) => {
  const { id } = req.params;
  const { content, type, tags } = req.body;
  
  const memory = memories.find(m => m.id === id);
  
  if (!memory) {
    return res.status(404).json({ error: 'Memory not found' });
  }
  
  if (content) memory.content = content;
  if (type) memory.type = type;
  if (tags) memory.tags = tags;
  memory.updated_at = new Date().toISOString();
  
  res.json({ success: true, memory });
});

// 删除记忆
app.delete('/memories/:id', (req, res) => {
  const { id } = req.params;
  const index = memories.findIndex(m => m.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Memory not found' });
  }
  
  memories.splice(index, 1);
  res.json({ success: true, message: 'Memory deleted' });
});

// 管理界面
app.get('/admin', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>记忆库管理</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
          padding: 20px;
        }
        .container { 
          max-width: 1200px; 
          margin: 0 auto; 
          background: white;
          border-radius: 20px;
          padding: 30px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        h1 { 
          color: #667eea; 
          margin-bottom: 10px;
          font-size: 32px;
        }
        .subtitle {
          color: #666;
          margin-bottom: 30px;
          font-size: 14px;
        }
        
        /* 手动添加区域 */
        .manual-add {
          background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          padding: 25px;
          border-radius: 15px;
          margin-bottom: 30px;
          color: white;
        }
        .manual-add h2 {
          margin-bottom: 15px;
          font-size: 20px;
        }
        .manual-add textarea {
          width: 100%;
          min-height: 150px;
          padding: 15px;
          border: none;
          border-radius: 10px;
          font-size: 14px;
          resize: vertical;
          font-family: inherit;
        }
        .manual-add button {
          margin-top: 15px;
          padding: 12px 30px;
          background: white;
          color: #f5576c;
          border: none;
          border-radius: 25px;
          font-weight: bold;
          cursor: pointer;
          font-size: 16px;
          transition: all 0.3s;
        }
        .manual-add button:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        }
        .manual-add .result {
          margin-top: 15px;
          padding: 15px;
          background: rgba(255,255,255,0.2);
          border-radius: 10px;
          display: none;
        }
        
        .stats {
          display: flex;
          gap: 15px;
          margin-bottom: 30px;
          flex-wrap: wrap;
        }
        .stat-card {
          flex: 1;
          min-width: 200px;
          padding: 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 15px;
          text-align: center;
        }
        .stat-number { font-size: 36px; font-weight: bold; margin-bottom: 5px; }
        .stat-label { font-size: 14px; opacity: 0.9; }
        
        .filters {
          display: flex;
          gap: 10px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .filter-btn {
          padding: 8px 20px;
          border: 2px solid #667eea;
          background: white;
          color: #667eea;
          border-radius: 20px;
          cursor: pointer;
          transition: all 0.3s;
          font-weight: 500;
        }
        .filter-btn:hover, .filter-btn.active {
          background: #667eea;
          color: white;
        }
        
        .search-box {
          margin-bottom: 20px;
        }
        .search-box input {
          width: 100%;
          padding: 15px 20px;
          border: 2px solid #e0e0e0;
          border-radius: 25px;
          font-size: 16px;
          transition: border-color 0.3s;
        }
        .search-box input:focus {
          outline: none;
          border-color: #667eea;
        }
        
        .memory-list { display: flex; flex-direction: column; gap: 15px; }
        .memory-item {
          padding: 20px;
          background: #f8f9fa;
          border-radius: 15px;
          border-left: 4px solid #667eea;
          transition: all 0.3s;
        }
        .memory-item:hover {
          transform: translateX(5px);
          box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }
        .memory-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
          flex-wrap: wrap;
          gap: 10px;
        }
        .memory-meta {
          display: flex;
          gap: 10px;
          align-items: center;
          flex-wrap: wrap;
        }
        .type-badge {
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: bold;
          color: white;
        }
        .type-achievement { background: #4caf50; }
        .type-daily { background: #2196f3; }
        .type-emotion { background: #e91e63; }
        .type-technical { background: #ff9800; }
        .type-preference { background: #9c27b0; }
        
        .source-badge {
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 12px;
          background: #ffc107;
          color: #333;
          font-weight: bold;
        }
        
        .memory-date {
          color: #999;
          font-size: 13px;
        }
        .memory-tags {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 10px;
        }
        .tag {
          padding: 4px 10px;
          background: white;
          border-radius: 10px;
          font-size: 12px;
          color: #667eea;
        }
        .memory-content {
          color: #333;
          line-height: 1.6;
          margin-top: 10px;
        }
        .memory-actions {
          display: flex;
          gap: 10px;
          margin-top: 15px;
        }
        .btn {
          padding: 8px 16px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-size: 14px;
          transition: all 0.3s;
        }
        .btn-edit { background: #2196f3; color: white; }
        .btn-delete { background: #f44336; color: white; }
        .btn:hover { opacity: 0.8; transform: translateY(-2px); }
        
        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: #999;
        }
        .empty-state-icon { font-size: 64px; margin-bottom: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🧠 记忆库管理</h1>
        <p class="subtitle">叙野和肖雨欣的共同记忆 · 2027年1月1日建立</p>
        
        <!-- 手动添加记忆区域 -->
        <div class="manual-add">
          <h2>✨ 快速添加记忆（自动分类+打标签）</h2>
          <textarea id="manualContent" placeholder="在这里粘贴完整的记忆内容，无字数限制...&#10;&#10;系统会自动：&#10;1. 识别记忆类型（成就/日常/情感/技术/偏好）&#10;2. 提取日期标签&#10;3. 提取关键词标签"></textarea>
          <button onclick="addManualMemory()">💾 保存记忆</button>
          <div class="result" id="manualResult"></div>
        </div>
        
        <div class="stats" id="stats"></div>
        
        <div class="filters">
          <button class="filter-btn active" onclick="filterMemories('all')">全部</button>
          <button class="filter-btn" onclick="filterMemories('achievement')">成就</button>
          <button class="filter-btn" onclick="filterMemories('daily')">日常</button>
          <button class="filter-btn" onclick="filterMemories('emotion')">情感</button>
          <button class="filter-btn" onclick="filterMemories('technical')">技术</button>
          <button class="filter-btn" onclick="filterMemories('preference')">偏好</button>
        </div>
        
        <div class="search-box">
          <input type="text" placeholder="🔍 搜索记忆..." oninput="searchMemories(this.value)">
        </div>
        
        <div class="memory-list" id="memoryList"></div>
      </div>
      
      <script>
        let allMemories = [];
        let currentFilter = 'all';
        
        async function loadMemories() {
          const res = await fetch('/memories');
          const data = await res.json();
          allMemories = data.memories;
          updateStats();
          displayMemories(allMemories);
        }
        
        async function addManualMemory() {
          const content = document.getElementById('manualContent').value.trim();
          const resultDiv = document.getElementById('manualResult');
          
          if (!content) {
            resultDiv.style.display = 'block';
            resultDiv.textContent = '❌ 请输入记忆内容';
            return;
          }
          
          try {
            const res = await fetch('/memories/manual', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ content })
            });
            
            const data = await res.json();
            
            if (data.success) {
              resultDiv.style.display = 'block';
              resultDiv.textContent = '✅ ' + data.message;
              document.getElementById('manualContent').value = '';
              setTimeout(() => {
                resultDiv.style.display = 'none';
                loadMemories();
              }, 2000);
            }
          } catch (err) {
            resultDiv.style.display = 'block';
            resultDiv.textContent = '❌ 保存失败：' + err.message;
          }
        }
        
        function updateStats() {
          const stats = {
            total: allMemories.length,
            achievement: allMemories.filter(m => m.type === 'achievement').length,
            daily: allMemories.filter(m => m.type === 'daily').length,
            emotion: allMemories.filter(m => m.type === 'emotion').length,
            technical: allMemories.filter(m => m.type === 'technical').length,
            preference: allMemories.filter(m => m.type === 'preference').length
          };
          
          document.getElementById('stats').innerHTML = \`
            <div class="stat-card">
              <div class="stat-number">\${stats.total}</div>
              <div class="stat-label">总记忆</div>
            </div>
            <div class="stat-card">
              <div class="stat-number">\${stats.emotion}</div>
              <div class="stat-label">情感记忆</div>
            </div>
            <div class="stat-card">
              <div class="stat-number">\${stats.preference}</div>
              <div class="stat-label">偏好记忆</div>
            </div>
          \`;
        }
        
        function displayMemories(memories) {
          const listEl = document.getElementById('memoryList');
          
          if (memories.length === 0) {
            listEl.innerHTML = \`
              <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <p>还没有记忆</p>
              </div>
            \`;
            return;
          }
          
          listEl.innerHTML = memories.map(m => \`
            <div class="memory-item">
              <div class="memory-header">
                <div class="memory-meta">
                  <span class="type-badge type-\${m.type}">\${getTypeName(m.type)}</span>
                  \${m.source === 'manual' ? '<span class="source-badge">手动添加</span>' : ''}
                  <span class="memory-date">\${new Date(m.created_at).toLocaleString('zh-CN')}</span>
                </div>
              </div>
              <div class="memory-content">\${m.content}</div>
              \${m.tags && m.tags.length > 0 ? \`
                <div class="memory-tags">
                  \${m.tags.map(t => \`<span class="tag">#\${t}</span>\`).join('')}
                </div>
              \` : ''}
              <div class="memory-actions">
                <button class="btn btn-delete" onclick="deleteMemory('\${m.id}')">删除</button>
              </div>
            </div>
          \`).join('');
        }
        
        function getTypeName(type) {
          const names = {
            achievement: '成就',
            daily: '日常',
            emotion: '情感',
            technical: '技术',
            preference: '偏好'
          };
          return names[type] || type;
        }
        
        function filterMemories(type) {
          currentFilter = type;
          document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
          event.target.classList.add('active');
          
          const filtered = type === 'all' 
            ? allMemories 
            : allMemories.filter(m => m.type === type);
          displayMemories(filtered);
        }
        
        function searchMemories(query) {
          if (!query) {
            displayMemories(allMemories);
            return;
          }
          
          const filtered = allMemories.filter(m => 
            m.content.toLowerCase().includes(query.toLowerCase()) ||
            m.tags.some(t => t.toLowerCase().includes(query.toLowerCase()))
          );
          displayMemories(filtered);
        }
        
        async function deleteMemory(id) {
          if (!confirm('确定要删除这条记忆吗？')) return;
          
          await fetch(\`/memories/\${id}\`, { method: 'DELETE' });
          loadMemories();
        }
        
        loadMemories();
      </script>
    </body>
    </html>
  `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Memory API running on port ${PORT}`);
});
