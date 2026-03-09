document.addEventListener('DOMContentLoaded', () => {
    const scheduleContainer = document.getElementById('schedule');
    const searchInput = document.getElementById('categorySearch');
    let allTalks = [];

    // 获取演讲数据
    fetch('/api/talks')
        .then(response => response.json())
        .then(data => {
            // 预计算每场演讲的时间信息，确保排序后时间依然正确
            allTalks = calculateTimes(data);
            render(allTalks);
        })
        .catch(error => console.error('Error loading talks:', error));

    // 搜索监听
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();
        if (searchTerm === '') {
            render(allTalks); // 恢复原始日程视图
        } else {
            renderSearchResults(searchTerm); // 显示排序后的搜索结果
        }
    });

    // 预计算时间逻辑
    function calculateTimes(talks) {
        let currentTime = new Date();
        currentTime.setHours(10, 0, 0);

        return talks.map((talk, index) => {
            const startTimeStr = formatTime(currentTime);
            const endTime = new Date(currentTime.getTime() + talk.duration * 60000);
            const endTimeStr = formatTime(endTime);
            
            const talkWithTime = {
                ...talk,
                startTimeStr,
                endTimeStr,
                originalIndex: index
            };

            // 更新下一次的开始时间（考虑过渡和午餐）
            let nextTime = new Date(endTime.getTime());
            if (index === 2) {
                nextTime = new Date(nextTime.getTime() + 60 * 60000); // 午餐 1 小时
            } else if (index < talks.length - 1) {
                nextTime = new Date(nextTime.getTime() + 10 * 60000); // 过渡 10 分钟
            }
            currentTime = nextTime;
            
            return talkWithTime;
        });
    }

    // 渲染原始日程（带午餐和过渡）
    function render(talks) {
        let html = '';
        talks.forEach((talk, index) => {
            html += createTalkCard(talk);

            // 插入午餐或过渡
            if (index === 2) {
                html += `
                    <div class="talk-card lunch">
                        <span>13:20 - 14:20</span>
                        <div>🍴 午餐休息 (1 小时)</div>
                    </div>
                `;
            } else if (index < talks.length - 1) {
                const transStart = talk.endTimeStr;
                const transEnd = talks[index+1].startTimeStr;
                html += `
                    <div class="talk-card transition">
                        <span>过渡时间: ${transStart} - ${transEnd} (10 分钟)</span>
                    </div>
                `;
            }
        });
        scheduleContainer.innerHTML = html;
    }

    // 渲染搜索结果（排序并高亮）
    function renderSearchResults(searchTerm) {
        // 对演讲进行排序：匹配类别项排在前面
        const sortedTalks = [...allTalks].sort((a, b) => {
            const aMatch = a.category.some(cat => cat.toLowerCase().includes(searchTerm));
            const bMatch = b.category.some(cat => cat.toLowerCase().includes(searchTerm));
            if (aMatch && !bMatch) return -1;
            if (!aMatch && bMatch) return 1;
            return a.originalIndex - b.originalIndex; // 同样匹配或不匹配时按原始顺序
        });

        let html = '<p class="search-hint">正在显示搜索结果（匹配项已置顶）：</p>';
        sortedTalks.forEach(talk => {
            const isMatch = talk.category.some(cat => cat.toLowerCase().includes(searchTerm));
            html += createTalkCard(talk, isMatch, !isMatch);
        });
        scheduleContainer.innerHTML = html;
    }

    function createTalkCard(talk, isHighlight = false, isDim = false) {
        const classes = `talk-card ${isHighlight ? 'highlight' : ''} ${isDim ? 'dim' : ''}`;
        return `
            <div class="${classes}">
                <span class="talk-time">${talk.startTimeStr} - ${talk.endTimeStr} (${talk.duration} 分钟)</span>
                <h2 class="talk-title">${talk.title}</h2>
                <div class="talk-speakers">演讲者: ${talk.speakers.join(', ')}</div>
                <div class="talk-categories">
                    ${talk.category.map(cat => `<span class="category-tag">${cat}</span>`).join('')}
                </div>
                <p class="talk-description">${talk.description}</p>
            </div>
        `;
    }

    function formatTime(date) {
        return date.toTimeString().substring(0, 5);
    }
});
