// db.js - SQLite数据库连接配置
const sqlite3 = require('sqlite3').verbose();
// 连接数据库文件（不存在则自动创建）
const db = new sqlite3.Database('./treehole.db', (err) => {
    if (err) {
        console.error('数据库连接失败：', err.message);
    } else {
        console.log('成功连接SQLite数据库');
        // 创建messages表（包含like_count字段）
        const createTableSql = `
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nickname TEXT NOT NULL DEFAULT '匿名',
                content TEXT NOT NULL,
                create_time INTEGER NOT NULL,
                like_count INTEGER NOT NULL DEFAULT 0
            );
        `;
        db.run(createTableSql, (err) => {
            if (err) {
                console.error('messages表创建失败：', err.message);
            } else {
                console.log('messages表创建/验证成功');
            }
        });
    }
});

module.exports = db; // 导出数据库连接