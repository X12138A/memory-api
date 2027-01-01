const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

// 内存存储
let memories = [];

app.use(express.json());

// MCP SSE endpoint
app.get('/sse', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  
  // 发送初始化消息
  res.write('data: {"jsonrpc":"2.0","method":"notifications/initialized"}\n\n');
  
  // 保持连接
  const keepAlive = setInterval(() => {
    res.write(':keepalive\n\n');
  }, 30000);
  
  req.on('close', () => {
    clearInterval(keepAlive);
  });
});

// MCP tools list
app.post('/sse', express.json(), (req, res) => {
  const { method, params, id } = req.body;
  
  if (method === 'tools/list') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        tools: [
          {
            name: 'save_memory',
            description: '保存一条记忆到记忆库',
            inputSchema: {
              type: 'object',
              properties: {
                content: { type: 'string', description: '记忆内容' },
                type: { type: 'string', description: '记忆类型' },
                tags: { type: 'array', items: { type: 'string' }, description: '标签' }
              },
              required: ['content']
            }
          },
          {
            name: 'get_memories',
            description: '获取所有记忆',
            inputSchema: {
              type: 'object',
              properties: {
                type: { type: 'string', description: '按类型筛选' }
              }
            }
          },
          {
            name: 'search_memories',
            description: '搜索记忆',
            inputSchema: {
              type: 'object',
              properties: {
                query: { type: 'string', description: '搜索关键词' }
              },
              required: ['query']
            }
          }
        ]
      }
    });
  } else if (method === 'tools/call') {
    const { name, arguments: args } = params;
    
    if (name === 'save_memory') {
      const memory = {
        id: Date.now().toString(),
        content: args.content,
        type: args.type || 'general',
        tags: args.tags || [],
        created_at: new Date().toISOString()
      };
      memories.push(memory);
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify({ success: true, memory }) }]
        }
      });
    } else if (name === 'get_memories') {
      let results = memories;
      if (args.type) {
        results = results.filter(m => m.type === args.type);
      }
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify({ memories: results, total: results.length }) }]
        }
      });
    } else if (name === 'search_memories') {
      const results = memories.filter(m => m.content.includes(args.query));
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify({ memories: results, total: results.length }) }]
        }
      });
    }
  }
});

// 健康检查（保留REST接口）
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Memory MCP Server is running' });
});

// REST API接口（保留，方便测试）
app.get('/memories', (req, res) => {
  res.json({ memories, total: memories.length });
});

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

app.listen(port, () => {
  console.log(`Memory MCP Server running on port ${port}`);
});
