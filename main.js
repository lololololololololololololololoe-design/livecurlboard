// =============================================
// Глобальные переменные и константы
// =============================================
let gameState = {
    team1_name: 'Команда А',
    team2_name: 'Команда Б',
    team1_score: 0,
    team2_score: 0,
    current_end: 1,
    hammer_team: 'team1',
    stones_position: null,
    last_updated: new Date().toISOString(),
    is_judge: false
};

let selectedStone = null;
let offset = {x: 0, y: 0};
let ctx = null;
let canvas = null;

// Размеры игрового поля (соотношение 1:2)
const fieldWidth = 400;
const fieldHeight = 800;
const stoneRadius = 12;
const STONE_DIAMETER = stoneRadius * 2;

// Константы для рисования дома
const HOUSE_RADIUS = 170;
const HOUSE_CENTER_X = fieldWidth / 2;
const HOUSE_CENTER_Y = HOUSE_RADIUS + STONE_DIAMETER;

// Начальные позиции камней
const RED_STONES_START_X = 80;
const YELLOW_STONES_START_X = fieldWidth - 80;
const STONES_START_Y = fieldHeight - 60;

// Позиция красной линии
const RED_LINE_Y = fieldHeight - 120;

// Цвета
const COLORS = {
    field: '#ffffff',
    houseOuter: '#e8f4f8',
    houseMiddle: '#fde8e8',
    houseInner: '#ffffff',
    houseCenter: '#2c3e50',
    line: '#bdc3c7',
    redLine: '#e74c3c',
    redStone: '#e74c3c',
    yellowStone: '#f1c40f',
    stoneBorder: '#2c3e50',
    stoneText: '#ffffff',
    selectedStone: '#3498db'
};

// Пароль судьи
const JUDGE_PASSWORD = 'judge123';

// Ключи для localStorage
const STORAGE_KEYS = {
    GAME_STATE: 'curlboard_game_state',
    JUDGE_STATE: 'curlboard_judge'
};

// =============================================
// Инициализация приложения
// =============================================
document.addEventListener('DOMContentLoaded', function() {
    // Обработка хэша в URL для навигации
    handleHashNavigation();
    
    // Загружаем состояние из localStorage
    loadGameStateFromStorage();
    
    // Инициализация интерфейса
    initInterface();
    
    console.log('LiveCurlBoard загружен и готов к работе!');
});

// Обработка навигации по хэшу
function handleHashNavigation() {
    window.addEventListener('hashchange', function() {
        console.log('Hash changed to:', window.location.hash);
        initInterface();
    });
}

// =============================================
// Работа с localStorage
// =============================================
function saveGameStateToStorage() {
    try {
        localStorage.setItem(STORAGE_KEYS.GAME_STATE, JSON.stringify(gameState));
        localStorage.setItem(STORAGE_KEYS.JUDGE_STATE, gameState.is_judge.toString());
        console.log('Game state saved to localStorage');
    } catch (e) {
        console.error('Ошибка сохранения в localStorage:', e);
    }
}

function loadGameStateFromStorage() {
    try {
        const savedGameState = localStorage.getItem(STORAGE_KEYS.GAME_STATE);
        const savedJudgeState = localStorage.getItem(STORAGE_KEYS.JUDGE_STATE);
        
        if (savedGameState) {
            const parsedState = JSON.parse(savedGameState);
            // Объединяем сохраненное состояние с дефолтными значениями
            gameState = {
                ...gameState,
                ...parsedState,
                stones_position: parsedState.stones_position || getInitialStonesPosition()
            };
        } else {
            // Первый запуск - инициализируем начальные позиции камней
            gameState.stones_position = getInitialStonesPosition();
        }
        
        if (savedJudgeState) {
            gameState.is_judge = savedJudgeState === 'true';
        }
        
        gameState.last_updated = new Date().toISOString();
        console.log('Game state loaded from localStorage, is_judge:', gameState.is_judge);
    } catch (e) {
        console.error('Ошибка загрузки из localStorage:', e);
        gameState.stones_position = getInitialStonesPosition();
    }
}

function getInitialStonesPosition() {
    const stones = {
        red: [],
        yellow: []
    };
    
    // Красные камни (левая сторона)
    for (let i = 1; i <= 8; i++) {
        stones.red.push({
            x: RED_STONES_START_X + (i - 1) * 10,
            y: STONES_START_Y,
            id: i
        });
    }
    
    // Желтые камни (правая сторона)
    for (let i = 1; i <= 8; i++) {
        stones.yellow.push({
            x: YELLOW_STONES_START_X - (i - 1) * 10,
            y: STONES_START_Y,
            id: i
        });
    }
    
    console.log('Initial stones position created');
    return stones;
}

// =============================================
// Инициализация интерфейса
// =============================================
function initInterface() {
    const container = document.getElementById('app-container');
    
    if (window.location.hash === '#judge-login') {
        renderJudgeLogin(container);
    } else {
        renderMainPage(container);
        // Инициализируем игровое поле после рендера главной страницы
        setTimeout(() => {
            initPlayingField();
            drawPlayingField();
        }, 100);
    }
}

function renderMainPage(container) {
    console.log('Rendering main page, is_judge:', gameState.is_judge);
    
    container.innerHTML = `
        <div class="app-header">
            <h1><i class="fas fa-hockey-puck"></i> LiveCurlBoard</h1>
            <div class="auth-status">
                ${gameState.is_judge ? 
                    `<span class="judge-badge"><i class="fas fa-gavel"></i> Судья</span>
                     <button class="btn-logout" id="logout-btn">Выйти</button>` : 
                    `<a href="#judge-login" class="btn-judge-login" id="login-btn">Войти как судья</a>`
                }
            </div>
        </div>

        <div class="game-info">
            <div class="team-info team-red">
                <h2>
                    <span id="team1-name">${gameState.team1_name}</span>
                    <i class="fas fa-hammer hammer-icon" id="team1-hammer" style="display: ${gameState.hammer_team === 'team1' ? 'inline-block' : 'none'}"></i>
                </h2>
                <div class="score" id="team1-score">${gameState.team1_score}</div>
            </div>
            
            <div class="end-selector">
                <div class="end-label">ЭНД</div>
                <div class="end-number" id="current-end">${gameState.current_end}</div>
                ${gameState.is_judge ? `
                <div class="end-controls">
                    <button class="end-btn" id="end-minus-btn"><i class="fas fa-minus"></i></button>
                    <select id="end-select">
                        ${Array.from({length: 12}, (_, i) => i + 1).map(i => 
                            `<option value="${i}" ${gameState.current_end === i ? 'selected' : ''}>Энд ${i}</option>`
                        ).join('')}
                    </select>
                    <button class="end-btn" id="end-plus-btn"><i class="fas fa-plus"></i></button>
                </div>` : ''}
            </div>
            
            <div class="team-info team-yellow">
                <h2>
                    <span id="team2-name">${gameState.team2_name}</span>
                    <i class="fas fa-hammer hammer-icon" id="team2-hammer" style="display: ${gameState.hammer_team === 'team2' ? 'inline-block' : 'none'}"></i>
                </h2>
                <div class="score" id="team2-score">${gameState.team2_score}</div>
            </div>
        </div>

        <div class="game-container">
            <div class="playing-field-container">
                <div class="playing-field" id="playing-field">
                    <!-- Canvas будет добавлен через JavaScript -->
                </div>
            </div>
            
            ${gameState.is_judge ? `
            <div class="judge-controls">
                <div class="control-section">
                    <h3><i class="fas fa-users"></i> Названия команд</h3>
                    <div class="edit-group">
                        <label for="edit-team1">Команда А:</label>
                        <input type="text" id="edit-team1" value="${gameState.team1_name}">
                    </div>
                    <div class="edit-group">
                        <label for="edit-team2">Команда Б:</label>
                        <input type="text" id="edit-team2" value="${gameState.team2_name}">
                    </div>
                    <div class="edit-group">
                        <label>Молоток у:</label>
                        <select id="hammer-team-select">
                            <option value="team1" ${gameState.hammer_team === 'team1' ? 'selected' : ''}>Команда А</option>
                            <option value="team2" ${gameState.hammer_team === 'team2' ? 'selected' : ''}>Команда Б</option>
                        </select>
                    </div>
                    <button class="btn-save" id="save-teams-btn"><i class="fas fa-save"></i> Сохранить названия</button>
                </div>
                
                <div class="control-section">
                    <h3><i class="fas fa-chart-line"></i> Счёт</h3>
                    <div class="edit-group">
                        <label for="edit-score1">Счёт А:</label>
                        <input type="number" id="edit-score1" min="0" value="${gameState.team1_score}">
                    </div>
                    <div class="edit-group">
                        <label for="edit-score2">Счёт Б:</label>
                        <input type="number" id="edit-score2" min="0" value="${gameState.team2_score}">
                    </div>
                    <button class="btn-save" id="save-scores-btn"><i class="fas fa-save"></i> Сохранить счёт</button>
                </div>
                
                <div class="control-section">
                    <h3><i class="fas fa-sliders-h"></i> Управление</h3>
                    <button class="btn-reset" id="reset-stones-btn"><i class="fas fa-undo"></i> Сброс камней</button>
                    <button class="btn-update" id="update-state-btn"><i class="fas fa-sync-alt"></i> Обновить для зрителей</button>
                </div>
                
                <div class="instructions">
                    <p><i class="fas fa-info-circle"></i> Для перемещения камней: перетащите их мышкой в нужное положение</p>
                    <p><i class="fas fa-hammer"></i> Молоток означает команду, которая делает последний бросок в энде</p>
                </div>
            </div>` : ''}
        </div>

        <div class="status-bar">
            <div class="last-update">
                <i class="fas fa-clock"></i> Последнее обновление: <span id="last-updated">${formatTime(gameState.last_updated)}</span>
            </div>
            <div class="stone-count">
                <span class="stone-count-red"><i class="fas fa-circle"></i> Красные: 8</span>
                <span class="stone-count-yellow"><i class="fas fa-circle"></i> Жёлтые: 8</span>
            </div>
        </div>
    `;
    
    // Добавляем обработчики событий после рендера
    setTimeout(() => {
        setupEventHandlers();
    }, 50);
}

function renderJudgeLogin(container) {
    container.innerHTML = `
        <div class="login-container">
            <div class="login-box">
                <h1><i class="fas fa-user-shield"></i> Вход для судьи</h1>
                <div id="login-error" class="error-message" style="display: none;"></div>
                <div class="form-group">
                    <label for="password">Пароль судьи:</label>
                    <input type="password" id="password" required>
                </div>
                <button class="btn-login" id="judge-login-btn"><i class="fas fa-sign-in-alt"></i> Войти</button>
                <a href="#" class="btn-back" id="back-btn"><i class="fas fa-arrow-left"></i> Назад к просмотру</a>
            </div>
        </div>
    `;
    
    // Добавляем обработчики событий
    setTimeout(() => {
        const loginBtn = document.getElementById('judge-login-btn');
        const backBtn = document.getElementById('back-btn');
        
        if (loginBtn) {
            loginBtn.addEventListener('click', loginJudge);
        }
        
        if (backBtn) {
            backBtn.addEventListener('click', function(e) {
                e.preventDefault();
                window.location.hash = '';
            });
        }
    }, 50);
}

function setupEventHandlers() {
    // Обработчики для кнопок
    const logoutBtn = document.getElementById('logout-btn');
    const loginBtn = document.getElementById('login-btn');
    const endMinusBtn = document.getElementById('end-minus-btn');
    const endPlusBtn = document.getElementById('end-plus-btn');
    const endSelect = document.getElementById('end-select');
    const saveTeamsBtn = document.getElementById('save-teams-btn');
    const saveScoresBtn = document.getElementById('save-scores-btn');
    const resetStonesBtn = document.getElementById('reset-stones-btn');
    const updateStateBtn = document.getElementById('update-state-btn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logoutJudge);
    }
    
    if (loginBtn) {
        loginBtn.addEventListener('click', function(e) {
            e.preventDefault();
            window.location.hash = '#judge-login';
        });
    }
    
    if (endMinusBtn) {
        endMinusBtn.addEventListener('click', function() {
            changeEnd(-1);
        });
    }
    
    if (endPlusBtn) {
        endPlusBtn.addEventListener('click', function() {
            changeEnd(1);
        });
    }
    
    if (endSelect) {
        endSelect.addEventListener('change', function() {
            selectEnd(this.value);
        });
    }
    
    if (saveTeamsBtn) {
        saveTeamsBtn.addEventListener('click', saveTeamNames);
    }
    
    if (saveScoresBtn) {
        saveScoresBtn.addEventListener('click', saveScores);
    }
    
    if (resetStonesBtn) {
        resetStonesBtn.addEventListener('click', resetStones);
    }
    
    if (updateStateBtn) {
        updateStateBtn.addEventListener('click', updateGameState);
    }
}

// =============================================
// Инициализация игрового поля (Canvas)
// =============================================
function initPlayingField() {
    const playingFieldElement = document.getElementById('playing-field');
    if (!playingFieldElement) {
        console.error('Playing field element not found!');
        return;
    }
    
    console.log('Initializing playing field...');
    
    // Очищаем поле
    playingFieldElement.innerHTML = '';
    
    // Создаем canvas элемент
    canvas = document.createElement('canvas');
    canvas.width = fieldWidth;
    canvas.height = fieldHeight;
    canvas.id = 'curling-canvas';
    canvas.style.borderRadius = '6px';
    
    playingFieldElement.appendChild(canvas);
    ctx = canvas.getContext('2d');
    
    console.log('Canvas created, is_judge:', gameState.is_judge);
    
    // Настройка обработчиков событий для судьи
    if (gameState.is_judge) {
        console.log('Setting up event listeners for judge');
        setupCanvasEventListeners(canvas);
    } else {
        console.log('Judge mode not active, event listeners not set');
    }
}

function setupCanvasEventListeners(canvasElement) {
    if (!canvasElement) return;
    
    console.log('Setting up canvas event listeners');
    
    // Мышь
    canvasElement.addEventListener('mousedown', handleMouseDown);
    canvasElement.addEventListener('mousemove', handleMouseMove);
    canvasElement.addEventListener('mouseup', handleMouseUp);
    canvasElement.addEventListener('mouseleave', handleMouseUp);
    
    // Сенсорные устройства
    canvasElement.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvasElement.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvasElement.addEventListener('touchend', handleTouchEnd);
}

// =============================================
// Отрисовка игрового поля
// =============================================
function drawPlayingField() {
    if (!ctx) {
        console.error('Canvas context not available!');
        return;
    }
    
    console.log('Drawing playing field...');
    
    // Очистка canvas
    ctx.clearRect(0, 0, fieldWidth, fieldHeight);
    
    // Фон поля
    ctx.fillStyle = COLORS.field;
    ctx.fillRect(0, 0, fieldWidth, fieldHeight);
    
    // Рисуем дом (концентрические круги)
    drawHouse();
    
    // Рисуем линии (центральные и красную)
    drawLines();
    
    // Рисуем камни
    drawStones();
    
    console.log('Playing field drawn successfully');
}

function drawHouse() {
    const centerX = HOUSE_CENTER_X;
    const centerY = HOUSE_CENTER_Y;
    
    // Внешний круг (синий)
    ctx.beginPath();
    ctx.arc(centerX, centerY, HOUSE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.houseOuter;
    ctx.fill();
    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Средний круг (красный) - 66%
    ctx.beginPath();
    ctx.arc(centerX, centerY, HOUSE_RADIUS * 0.66, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.houseMiddle;
    ctx.fill();
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Внутренний круг (белый) - 33%
    ctx.beginPath();
    ctx.arc(centerX, centerY, HOUSE_RADIUS * 0.33, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.houseInner;
    ctx.fill();
    ctx.strokeStyle = COLORS.stoneBorder;
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Центральная точка - 8.3%
    ctx.beginPath();
    ctx.arc(centerX, centerY, HOUSE_RADIUS * 0.083, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.houseCenter;
    ctx.fill();
    
    // Добавляем тени для объемности
    ctx.beginPath();
    ctx.arc(centerX, centerY, HOUSE_RADIUS, 0, Math.PI * 2);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
}

function drawLines() {
    // Центральные пунктирные линии
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    
    // Вертикальная линия через центр дома
    ctx.beginPath();
    ctx.moveTo(HOUSE_CENTER_X, 0);
    ctx.lineTo(HOUSE_CENTER_X, fieldHeight);
    ctx.stroke();
    
    // Горизонтальная линия через центр дома
    ctx.beginPath();
    ctx.moveTo(0, HOUSE_CENTER_Y);
    ctx.lineTo(fieldWidth, HOUSE_CENTER_Y);
    ctx.stroke();
    
    // Верхняя линия (касается дома)
    ctx.beginPath();
    ctx.moveTo(0, HOUSE_CENTER_Y - HOUSE_RADIUS);
    ctx.lineTo(fieldWidth, HOUSE_CENTER_Y - HOUSE_RADIUS);
    ctx.stroke();
    
    // Сброс пунктира
    ctx.setLineDash([]);
    
    // КРАСНАЯ ЛИНИЯ СНИЗУ
    ctx.beginPath();
    ctx.moveTo(0, RED_LINE_Y);
    ctx.lineTo(fieldWidth, RED_LINE_Y);
    ctx.strokeStyle = COLORS.redLine;
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Подпись для красной линии
    ctx.font = 'bold 12px Arial';
    ctx.fillStyle = COLORS.redLine;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Линия камней', 10, RED_LINE_Y - 15);
    
    ctx.lineWidth = 1;
}

function drawStones() {
    if (!gameState.stones_position) {
        console.error('No stones position data!');
        return;
    }
    
    console.log('Drawing stones, red:', gameState.stones_position.red.length, 'yellow:', gameState.stones_position.yellow.length);
    
    // Рисуем красные камни
    gameState.stones_position.red.forEach(stone => {
        drawStone(stone.x, stone.y, COLORS.redStone, stone.id);
    });
    
    // Рисуем желтые камни
    gameState.stones_position.yellow.forEach(stone => {
        drawStone(stone.x, stone.y, COLORS.yellowStone, stone.id);
    });
}

function drawStone(x, y, color, id) {
    // Внешняя обводка
    ctx.beginPath();
    ctx.arc(x, y, stoneRadius + 1, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.stoneBorder;
    ctx.fill();
    
    // Основной круг камня
    ctx.beginPath();
    ctx.arc(x, y, stoneRadius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    
    // Внутренний круг для объема
    ctx.beginPath();
    ctx.arc(x, y, stoneRadius * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = color === COLORS.redStone ? 
        'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.3)';
    ctx.fill();
    
    // Номер камня
    ctx.fillStyle = COLORS.stoneText;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(id, x, y);
    
    // Подсветка выбранного камня
    if (selectedStone && selectedStone.x === x && selectedStone.y === y) {
        ctx.beginPath();
        ctx.arc(x, y, stoneRadius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = COLORS.selectedStone;
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Анимация подсветки
        ctx.beginPath();
        ctx.arc(x, y, stoneRadius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(52, 152, 219, 0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

// =============================================
// Обработка событий мыши/тач для судьи
// =============================================
function handleMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    selectedStone = findStoneAtPosition(x, y);
    
    if (selectedStone) {
        console.log('Stone selected:', selectedStone);
        offset.x = x - selectedStone.x;
        offset.y = y - selectedStone.y;
        drawPlayingField();
    }
}

function handleMouseMove(e) {
    if (!selectedStone) return;
    
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left - offset.x;
    const y = e.clientY - rect.top - offset.y;
    
    // Ограничение перемещения в пределах поля
    selectedStone.x = Math.max(stoneRadius, Math.min(fieldWidth - stoneRadius, x));
    selectedStone.y = Math.max(stoneRadius, Math.min(fieldHeight - stoneRadius, y));
    
    drawPlayingField();
}

function handleMouseUp() {
    if (selectedStone) {
        console.log('Stone dropped at:', selectedStone.x, selectedStone.y);
        selectedStone = null;
        if (gameState.is_judge) {
            saveGameStateToStorage();
        }
    }
}

function handleTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

function handleTouchMove(e) {
    if (!selectedStone) return;
    
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

function handleTouchEnd(e) {
    e.preventDefault();
    const mouseEvent = new MouseEvent('mouseup');
    canvas.dispatchEvent(mouseEvent);
}

// =============================================
// Вспомогательные функции
// =============================================
function findStoneAtPosition(x, y) {
    if (!gameState.stones_position) return null;
    
    // Проверяем красные камни
    for (let stone of gameState.stones_position.red) {
        const distance = Math.sqrt((x - stone.x) ** 2 + (y - stone.y) ** 2);
        if (distance <= stoneRadius) {
            return stone;
        }
    }
    
    // Проверяем желтые камни
    for (let stone of gameState.stones_position.yellow) {
        const distance = Math.sqrt((x - stone.x) ** 2 + (y - stone.y) ** 2);
        if (distance <= stoneRadius) {
            return stone;
        }
    }
    
    return null;
}

function formatTime(timestamp) {
    try {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    } catch (e) {
        return new Date().toLocaleTimeString();
    }
}

// =============================================
// Функции для управления интерфейсом
// =============================================
function updateGameState() {
    gameState.last_updated = new Date().toISOString();
    saveGameStateToStorage();
    showNotification('Изменения сохранены!', 'success');
    updateLastUpdatedDisplay();
}

function updateLastUpdatedDisplay() {
    const element = document.getElementById('last-updated');
    if (element) {
        element.textContent = formatTime(gameState.last_updated);
    }
}

function saveTeamNames() {
    if (!gameState.is_judge) return;
    
    const team1Input = document.getElementById('edit-team1');
    const team2Input = document.getElementById('edit-team2');
    const hammerSelect = document.getElementById('hammer-team-select');
    
    if (team1Input && team2Input && hammerSelect) {
        gameState.team1_name = team1Input.value.trim() || 'Команда А';
        gameState.team2_name = team2Input.value.trim() || 'Команда Б';
        gameState.hammer_team = hammerSelect.value;
        
        // Обновляем отображение
        const team1NameElement = document.getElementById('team1-name');
        const team2NameElement = document.getElementById('team2-name');
        const team1Hammer = document.getElementById('team1-hammer');
        const team2Hammer = document.getElementById('team2-hammer');
        
        if (team1NameElement) team1NameElement.textContent = gameState.team1_name;
        if (team2NameElement) team2NameElement.textContent = gameState.team2_name;
        
        if (team1Hammer && team2Hammer) {
            team1Hammer.style.display = gameState.hammer_team === 'team1' ? 'inline-block' : 'none';
            team2Hammer.style.display = gameState.hammer_team === 'team2' ? 'inline-block' : 'none';
        }
        
        updateGameState();
    }
}

function saveScores() {
    if (!gameState.is_judge) return;
    
    const score1Input = document.getElementById('edit-score1');
    const score2Input = document.getElementById('edit-score2');
    
    if (score1Input && score2Input) {
        gameState.team1_score = parseInt(score1Input.value) || 0;
        gameState.team2_score = parseInt(score2Input.value) || 0;
        
        // Обновляем отображение
        const score1Element = document.getElementById('team1-score');
        const score2Element = document.getElementById('team2-score');
        
        if (score1Element) score1Element.textContent = gameState.team1_score;
        if (score2Element) score2Element.textContent = gameState.team2_score;
        
        updateGameState();
    }
}

function changeEnd(delta) {
    if (!gameState.is_judge) return;
    
    let newEnd = gameState.current_end + delta;
    newEnd = Math.max(1, Math.min(12, newEnd));
    
    gameState.current_end = newEnd;
    
    // Обновляем отображение
    const currentEndElement = document.getElementById('current-end');
    const endSelectElement = document.getElementById('end-select');
    
    if (currentEndElement) currentEndElement.textContent = newEnd;
    if (endSelectElement) endSelectElement.value = newEnd;
    
    updateGameState();
}

function selectEnd(end) {
    if (!gameState.is_judge) return;
    
    gameState.current_end = parseInt(end);
    
    // Обновляем отображение
    const currentEndElement = document.getElementById('current-end');
    if (currentEndElement) {
        currentEndElement.textContent = end;
    }
    
    updateGameState();
}

function resetStones() {
    if (!gameState.is_judge) return;
    
    if (confirm('Вернуть все камни в исходное положение? Все текущие позиции будут потеряны.')) {
        gameState.stones_position = getInitialStonesPosition();
        drawPlayingField();
        updateGameState();
        showNotification('Камни возвращены в исходное положение', 'success');
    }
}

// =============================================
// Функции для входа/выхода судьи
// =============================================
function loginJudge() {
    const passwordInput = document.getElementById('password');
    const errorElement = document.getElementById('login-error');
    
    if (!passwordInput || !errorElement) return;
    
    const password = passwordInput.value;
    
    if (password === JUDGE_PASSWORD) {
        gameState.is_judge = true;
        saveGameStateToStorage();
        window.location.hash = '';
        showNotification('Вы вошли как судья', 'success');
        
        // Перерисовываем интерфейс
        setTimeout(() => {
            initInterface();
        }, 100);
    } else {
        errorElement.textContent = 'Неверный пароль';
        errorElement.style.display = 'block';
        passwordInput.value = '';
        passwordInput.focus();
    }
}

function logoutJudge() {
    gameState.is_judge = false;
    saveGameStateToStorage();
    
    // Перезагружаем страницу для полного сброса
    window.location.reload();
}

// =============================================
// Уведомления
// =============================================
function showNotification(message, type) {
    // Удаляем существующие уведомления
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => {
        notification.style.animation = 'slideOut 0.4s ease-out';
        setTimeout(() => notification.remove(), 400);
    });
    
    // Создаем новое уведомление
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    // Иконка в зависимости от типа
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle';
    
    notification.innerHTML = `
        <i class="fas ${icon}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // Автоматическое удаление через 5 секунд
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.4s ease-out';
        setTimeout(() => notification.remove(), 400);
    }, 5000);
}

// =============================================
// Глобальные функции для отладки
// =============================================
window.debugGameState = function() {
    console.log('Current game state:', gameState);
    console.log('Canvas exists:', !!canvas);
    console.log('Context exists:', !!ctx);
    console.log('is_judge:', gameState.is_judge);
};

window.resetGame = function() {
    localStorage.clear();
    window.location.reload();
};