const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./db'); // 引入SQLite数据库连接
const app = express();
const port = 3000;
const PATH_PREFIX = '/239480402'; 


app.use(cors()); // 跨域必须放最前面
app.use(bodyParser.json()); 

app.use(PATH_PREFIX, express.static(__dirname + '/public'));

// 访问前缀路径指向首页
app.get(PATH_PREFIX, (req, res) => {
  res.sendFile(__dirname + '/index.html');
});

// 1. 提交留言接口（POST）
app.post(`${PATH_PREFIX}/api/message`, (req, res) => {
    const { nickname, content } = req.body;
    // 验证内容非空
    if (!content || content.trim() === '') {
        return res.json({ code: 400, msg: '留言内容不能为空' });
    }
    // 验证内容长度
    if (content.length > 500) {
        return res.json({ code: 400, msg: '留言内容不能超过500字' });
    }
    // 插入数据库的SQL语句
    const insertSql = `
        INSERT INTO messages (nickname, content, create_time)
        VALUES (?, ?, ?);
    `;
    const createTime = Date.now(); 
    db.run(insertSql, [nickname || '匿名', content, createTime], function (err) {
        if (err) {
            console.error('插入留言失败：', err.message);
            return res.json({ code: 500, msg: '提交留言失败' });
        }
        // this.lastID是插入后的自增ID
        res.json({
            code: 200,
            msg: '留言提交成功',
            data: { id: this.lastID, nickname: nickname || '匿名', content, createTime }
        });
    });
});

// 2. 获取随机6条留言接口（GET）
app.get(`${PATH_PREFIX}/api/messages/random`, (req, res) => {
    // 随机查询6条留言的SQL
    const selectSql = `
        SELECT * FROM messages
        ORDER BY RANDOM()
        LIMIT 6;
    `;
    // 执行查询
    db.all(selectSql, [], (err, rows) => {
        if (err) {
            console.error('查询留言失败：', err.message);
            return res.json({ code: 500, msg: '获取留言失败' });
        }
        // 格式化返回数据（与前端适配）
        const messages = rows.map(row => ({
            id: row.id,
            nickname: row.nickname,
            content: row.content,
            createTime: row.create_time,
            likeCount: row.like_count//新增：返回点赞数
        }));
        res.json({ code: 200, msg: '获取成功', data: messages });
    });
});

// 3. 删除留言（DELETE）
app.delete(`${PATH_PREFIX}/api/message/:id`, (req, res) => {
    // 获取前端传递的留言ID
    const messageId = req.params.id;
    try {
        // 准备删除SQL语句
        const deleteStmt = db.prepare('DELETE FROM messages WHERE id = ?');
        const result = deleteStmt.run(messageId);
        
        if (result.changes > 0) {
            // changes > 0 表示删除成功
            res.json({ code: 200, msg: '留言删除成功' });
        } else {
            res.json({ code: 400, msg: '留言不存在或已被删除' });
        }
    } catch (err) {
        console.error('删除留言失败：', err.message);
        res.json({ code: 500, msg: '删除留言失败' });
    }
});

// 4. 留言点赞接口（POST）
app.post(`${PATH_PREFIX}/api/message/:id/like`, (req, res) => {
    const messageId = req.params.id; // 获取前端传递的留言ID
    try {
        // 第一步：查询当前点赞数（确保留言存在）
        const selectSql = 'SELECT like_count FROM messages WHERE id = ?';
        db.get(selectSql, [messageId], (err, row) => {
            if (err) {
                console.error('查询点赞数失败：', err.message);
                return res.json({ code: 500, msg: '点赞失败' });
            }
            if (!row) {
                // 留言不存在
                return res.json({ code: 400, msg: '留言不存在' });
            }
            // 第二步：更新点赞数（+1）
            const newLikeCount = row.like_count + 1;
            const updateSql = 'UPDATE messages SET like_count = ? WHERE id = ?';
            db.run(updateSql, [newLikeCount, messageId], (err) => {
                if (err) {
                    console.error('更新点赞数失败：', err.message);
                    return res.json({ code: 500, msg: '点赞失败' });
                }
                // 返回成功结果和最新点赞数
                res.json({
                    code: 200,
                    msg: '点赞成功',
                    data: { likeCount: newLikeCount }
                });
            });
        });
    } catch (err) {
        console.error('点赞接口异常：', err.message);
        res.json({ code: 500, msg: '点赞失败' });
    }
});

// 全局404处理 
app.use((req, res) => {
  res.status(404).json({ code: 404, msg: '接口路径不存在' });
});

// 启动服务 
app.listen(port, () => {
  console.log(`树洞后端服务运行在 http://localhost:${port}${PATH_PREFIX}`);
  console.log('成功连接SQLite数据库');
});