// 全局配置
const BASE_URL = `${window.location.origin}/239480402/api`;
// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    // ===== 进场动画控制：仅新会话首次加载执行 =====
    const coverLayer = document.getElementById('cover-layer');
    const hasPlayedAnimationInSession = sessionStorage.getItem('treeHoleAnimationPlayed') === 'true';

    if (!hasPlayedAnimationInSession) {
        coverLayer.classList.add('fade-in');
        // 浮现动画结束后触发撕裂（1.5s后）
        setTimeout(() => {
            coverLayer.classList.add('tear');
            // 撕裂动画结束后隐藏遮罩（1.2s后）
            setTimeout(() => {
                coverLayer.style.display = 'none';
            }, 1200);
        }, 1500);
        sessionStorage.setItem('treeHoleAnimationPlayed', 'true');
    } else {
        coverLayer.style.display = 'none';
    }

    // ===== 获取DOM元素 =====
    const nicknameInput = document.getElementById('nickname');
    const contentTextarea = document.getElementById('content');
    const charNumSpan = document.getElementById('charNum');
    const submitBtn = document.getElementById('submit-btn');
    const refreshBtn = document.getElementById('refresh-btn');
    const messageGrid = document.getElementById('message-grid');

    // ===== 事件委托：处理点赞/删除按钮点击 =====
    messageGrid.addEventListener('click', async (e) => {
        // 处理点赞逻辑
        if (e.target.closest('.like-btn')) {
            e.preventDefault();
            e.stopPropagation();
            const likeBtn = e.target.closest('.like-btn');
            const messageId = likeBtn.dataset.id;
            const likeCountSpan = likeBtn.querySelector('.like-count');

            try {
                const response = await fetch(`${BASE_URL}/message/${messageId}/like`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });
                const result = await response.json();
                if (result.code === 200) {
                    likeCountSpan.textContent = result.data.likeCount;
                } else {
                    alert(`点赞失败：${result.msg}`);
                }
            } catch (error) {
                console.error('点赞失败：', error);
                alert('网络异常，点赞失败！');
            }
        }

        // 处理删除逻辑
        if (e.target.closest('.delete-btn')) {
            e.preventDefault();
            e.stopPropagation();
            const deleteBtn = e.target.closest('.delete-btn');
            const messageId = deleteBtn.dataset.id;
            const isConfirm = confirm('确定要删除这条留言吗？删除后无法恢复哦～');

            if (!isConfirm) return;
            try {
                const response = await fetch(`${BASE_URL}/message/${messageId}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' }
                });
                const result = await response.json();
                if (result.code === 200) {
                    alert('留言删除成功！');
                    getRandomMessages();
                } else {
                    alert(result.msg);
                }
            } catch (error) {
                console.error('删除失败：', error);
                alert('网络异常，删除失败！');
            }
        }
    });

    // ===== 字符计数功能 =====
    contentTextarea.addEventListener('input', () => {
        const length = contentTextarea.value.trim().length;
        charNumSpan.textContent = length;
        submitBtn.disabled = length === 0 || length > 500;

        // 重置提示框
        const submitTip = document.getElementById('submit-tip');
        if (submitTip) submitTip.style.display = 'none';
    });

    // ===== 提交留言功能 =====
    submitBtn.addEventListener('click', async () => {
        const nickname = nicknameInput.value.trim();
        const content = contentTextarea.value.trim();
        const submitTip = document.getElementById('submit-tip');

        // 重置提示框
        submitTip.style.display = 'none';
        submitTip.textContent = '';

        // 表单校验
        let isValid = true;
        if (!nickname) {
            isValid = false;
            submitTip.textContent = '⚠️ 昵称不能为空！';
        } else if (!content) {
            isValid = false;
            submitTip.textContent = '⚠️ 留言内容不能为空！';
        }

        if (!isValid) {
            submitTip.style.display = 'block';
            return;
        }

        // 发送提交请求
        try {
            const response = await fetch(`${BASE_URL}/message`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nickname, content })
            });
            const result = await response.json();

            if (result.code === 200) {
                alert('留言发布成功！');
                // 清空输入框
                nicknameInput.value = '';
                contentTextarea.value = '';
                charNumSpan.textContent = '0';
                getRandomMessages();
            } else {
                alert(`发布失败：${result.msg}`);
            }
        } catch (error) {
            console.error('提交留言失败：', error);
            alert('网络异常，请检查后端服务是否启动！');
        }
    });

    // ===== 获取随机留言功能 =====
    async function getRandomMessages() {
        messageGrid.innerHTML = '<div class="loading">加载中...</div>';
        try {
            const response = await fetch(`${BASE_URL}/messages/random?limit=6`);
            const result = await response.json();

            if (result.code === 200 && result.data.length > 0) {
                renderMessages(result.data);
            } else {
                messageGrid.innerHTML = '<div class="empty">树洞里暂无留言，快来发布第一条吧～</div>';
            }
        } catch (error) {
            console.error('获取留言失败：', error);
            messageGrid.innerHTML = '<div class="empty">加载失败，请刷新页面重试</div>';
        }
    }

    // ===== 渲染留言列表 =====
    function renderMessages(messages) {
        messageGrid.innerHTML = '';
        const moodTags = ['neutral', 'anxious', 'happy'];
        const showMessages = messages.slice(0, 6);

        showMessages.forEach(msg => {
            const randomMood = moodTags[Math.floor(Math.random() * moodTags.length)];
            // 时间格式化
            const formatTime = (timestamp) => {
                const date = new Date(timestamp);
                return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
            };
            // 创建留言卡片
            const card = document.createElement('div');
            card.className = 'message-card';
            card.innerHTML = `
                <div class="user-info">
                    <span class="username">${escapeHtml(msg.nickname)}</span>
                    <span class="mood-tag tag-${randomMood}">${randomMood}</span>
                </div>
                <div class="message-content">${escapeHtml(msg.content)}</div>
                <div class="message-time">${formatTime(msg.createTime)}</div>
                <button type="button" class="like-btn" data-id="${msg.id}">
                    👍 <span class="like-count">${msg.likeCount || 0}</span>
                </button>
                <button type="button" class="delete-btn" data-id="${msg.id}">删除</button>
            `;
            messageGrid.appendChild(card);
        });
    }

    // ===== 防XSS攻击：HTML转义 =====
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ===== 初始化与事件绑定 =====
    getRandomMessages(); // 页面加载时获取留言
    refreshBtn.addEventListener('click', getRandomMessages); // 刷新按钮绑定
});    