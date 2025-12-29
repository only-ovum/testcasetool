// app.js - 测试用例评级工具主逻辑

// 全局状态
let currentMode = 'general'; // 当前模式 'general' 或 'gaode'
let currentSelections = {};  // 当前用户选择
let savedCases = [];         // 本次会话保存的用例

// DOM 元素引用
let domRefs = {};

// 初始化函数
function init() {
    // 获取DOM引用
    domRefs = {
        standardMode: document.getElementById('standardMode'),
        modeHint: document.getElementById('modeHint'),
        testCaseName: document.getElementById('testCaseName'),
        dimensionsContainer: document.getElementById('dimensionsContainer'),
        templateButtons: document.getElementById('templateButtons'),
        levelBadge: document.getElementById('levelBadge'),
        levelDescription: document.getElementById('levelDescription'),
        testScenario: document.getElementById('testScenario'),
        ratioHint: document.getElementById('ratioHint'),
        saveCase: document.getElementById('saveCase'),
        clearAll: document.getElementById('clearAll'),
        caseListContainer: document.getElementById('caseListContainer')
    };

    // 初始化选择状态
    initSelections();
    
    // 渲染初始界面
    renderDimensions();
    renderTemplates();
    updateResult();
    renderCaseList();
    
    // 绑定事件监听器
    bindEvents();
    
    // 更新模式提示
    updateModeHint();
}

// 初始化选择状态对象
function initSelections() {
    const config = RatingConfig[currentMode];
    currentSelections = {};
    config.dimensions.forEach(dim => {
        currentSelections[dim.id] = [];
    });
}

// 渲染评估维度
function renderDimensions() {
    const config = RatingConfig[currentMode];
    domRefs.dimensionsContainer.innerHTML = '';
    
    config.dimensions.forEach(dimension => {
        const dimElement = document.createElement('div');
        dimElement.className = 'dimension';
        dimElement.id = `dimension-${dimension.id}`;
        
        let criteriaHTML = '';
        dimension.criteria.forEach(criterion => {
            const isSelected = currentSelections[dimension.id].includes(criterion.id);
            const inputType = dimension.multiSelect ? 'checkbox' : 'radio';
            const nameAttr = dimension.multiSelect ? '' : `name="${dimension.id}"`;
            
            criteriaHTML += `
                <label class="criterion ${isSelected ? 'selected' : ''}">
                    <input type="${inputType}" ${nameAttr} 
                           data-dimension="${dimension.id}" 
                           value="${criterion.id}" 
                           ${isSelected ? 'checked' : ''}>
                    <span class="criterion-text">${criterion.text}</span>
                </label>
            `;
        });
        
        dimElement.innerHTML = `
            <div class="dimension-title">
                <span>${dimension.title}</span>
            </div>
            <div class="criteria-container">
                ${criteriaHTML}
            </div>
        `;
        
        domRefs.dimensionsContainer.appendChild(dimElement);
    });
    
    // 重新绑定选项事件
    bindCriteriaEvents();
}

// 渲染快速模板按钮
function renderTemplates() {
    const config = RatingConfig[currentMode];
    domRefs.templateButtons.innerHTML = '';
    
    config.templates.forEach(template => {
        const button = document.createElement('button');
        button.className = 'template-btn';
        button.textContent = template.name;
        button.dataset.templateId = template.id;
        button.addEventListener('click', () => applyTemplate(template.selections));
        domRefs.templateButtons.appendChild(button);
    });
}

// 绑定事件监听器
function bindEvents() {
    // 模式切换
    domRefs.standardMode.addEventListener('change', function() {
        currentMode = this.value;
        initSelections(); // 重置选择
        renderDimensions(); // 重新渲染维度
        renderTemplates(); // 重新渲染模板
        updateResult(); // 更新结果
        updateModeHint(); // 更新提示
    });
    
    // 保存用例
    domRefs.saveCase.addEventListener('click', saveTestCase);
    
    // 清空选择
    domRefs.clearAll.addEventListener('click', clearAllSelections);
}

// 绑定评估选项事件
function bindCriteriaEvents() {
    document.querySelectorAll('.criterion input').forEach(input => {
        input.addEventListener('change', handleCriteriaChange);
    });
}

// 处理评估选项变化
function handleCriteriaChange(event) {
    const input = event.target;
    const dimension = input.dataset.dimension;
    const value = input.value;
    const isRadio = input.type === 'radio';
    
    // 更新当前选择状态
    if (isRadio) {
        // 单选框：清空后添加新值
        currentSelections[dimension] = [value];
        
        // 更新UI选中状态
        document.querySelectorAll(`input[name="${dimension}"]`).forEach(radio => {
            const label = radio.closest('.criterion');
            if (radio.checked) {
                label.classList.add('selected');
            } else {
                label.classList.remove('selected');
            }
        });
    } else {
        // 复选框：切换值
        const index = currentSelections[dimension].indexOf(value);
        if (input.checked && index === -1) {
            currentSelections[dimension].push(value);
        } else if (!input.checked && index !== -1) {
            currentSelections[dimension].splice(index, 1);
        }
        
        // 更新UI选中状态
        const label = input.closest('.criterion');
        label.classList.toggle('selected', input.checked);
    }
    
    // 特殊逻辑：如果选中了"none"，清空其他选项
    if (value === 'none' && input.checked) {
        const config = RatingConfig[currentMode];
        const dimensionObj = config.dimensions.find(d => d.id === dimension);
        
        dimensionObj.criteria.forEach(criterion => {
            if (criterion.id !== 'none') {
                const checkbox = document.querySelector(`input[data-dimension="${dimension}"][value="${criterion.id}"]`);
                if (checkbox) {
                    checkbox.checked = false;
                    const label = checkbox.closest('.criterion');
                    label.classList.remove('selected');
                    
                    // 从选择状态中移除
                    const idx = currentSelections[dimension].indexOf(criterion.id);
                    if (idx !== -1) {
                        currentSelections[dimension].splice(idx, 1);
                    }
                }
            }
        });
    }
    
    // 更新结果
    updateResult();
}

// 应用模板
function applyTemplate(templateSelections) {
    // 清空当前选择
    clearAllSelections();
    
    // 应用模板选择
    for (const dimension in templateSelections) {
        const values = templateSelections[dimension];
        values.forEach(value => {
            const input = document.querySelector(`input[data-dimension="${dimension}"][value="${value}"]`);
            if (input) {
                input.checked = true;
                const label = input.closest('.criterion');
                label.classList.add('selected');
                currentSelections[dimension].push(value);
            }
        });
    }
    
    // 更新结果
    updateResult();
}

// 清空所有选择
function clearAllSelections() {
    // 重置状态
    initSelections();
    
    // 重置UI
    document.querySelectorAll('.criterion input').forEach(input => {
        input.checked = false;
    });
    document.querySelectorAll('.criterion').forEach(label => {
        label.classList.remove('selected');
    });
    
    // 更新结果
    updateResult();
}

// 更新评定结果
function updateResult() {
    const config = RatingConfig[currentMode];
    const level = config.getLevel(currentSelections);
    const details = LevelDetails[level][currentMode];
    const ratios = config.levelRatios[level];
    
    // 更新UI
    domRefs.levelBadge.textContent = level;
    domRefs.levelBadge.className = `level-badge level-${level.toLowerCase()}`;
    domRefs.levelDescription.textContent = details.description;
    domRefs.testScenario.textContent = details.scenario;
    domRefs.ratioHint.textContent = `建议占比：${ratios}`;
}

// 更新模式提示
function updateModeHint() {
    const config = RatingConfig[currentMode];
    domRefs.modeHint.textContent = config.description;
}

// 保存测试用例
function saveTestCase() {
    const testCaseName = domRefs.testCaseName.value.trim() || `未命名用例_${Date.now().toString().slice(-6)}`;
    
    if (!testCaseName) {
        alert('请输入测试用例名称');
        return;
    }
    
    const config = RatingConfig[currentMode];
    const level = config.getLevel(currentSelections);
    const details = LevelDetails[level][currentMode];
    
    const testCase = {
        id: Date.now(),
        name: testCaseName,
        level: level,
        mode: currentMode,
        details: details,
        selections: JSON.parse(JSON.stringify(currentSelections)), // 深拷贝
        timestamp: new Date().toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit'
        })
    };
    
    savedCases.unshift(testCase);
    
    // 更新列表
    renderCaseList();
    
    // 清空表单，准备下一个
    clearAllSelections();
    domRefs.testCaseName.value = '';
    
    // 轻微视觉反馈
    const originalText = domRefs.saveCase.textContent;
    domRefs.saveCase.textContent = '✅ 已保存！';
    setTimeout(() => {
        domRefs.saveCase.textContent = originalText;
    }, 1500);
}

// 渲染用例列表
function renderCaseList() {
    if (savedCases.length === 0) {
        domRefs.caseListContainer.innerHTML = '<p class="empty-hint">暂无评定记录，开始评定并保存后会显示在这里。</p>';
        return;
    }
    
    let casesHTML = '';
    savedCases.forEach(caseItem => {
        // 生成特征描述
        const features = [];
        if (caseItem.selections.impact && caseItem.selections.impact.length > 0) {
            const impactTexts = caseItem.selections.impact.map(i => {
                const map = {
                    'data_loss': '数据安全', 'system_crash': '系统稳定', 
                    'security': '安全', 'minor_issue': '轻微影响'
                };
                return map[i] || i;
            });
            features.push(`影响：${impactTexts.join('、')}`);
        }
        
        if (caseItem.selections.frequency && caseItem.selections.frequency.length > 0) {
            const freqTexts = caseItem.selections.frequency.map(f => {
                const map = {
                    'daily': '高频', 'regular': '定期', 
                    'occasional': '偶尔', 'rare': '极少'
                };
                return map[f] || f;
            });
            features.push(`频率：${freqTexts.join('、')}`);
        }
        
        casesHTML += `
            <div class="case-item ${caseItem.level.toLowerCase()}">
                <div class="case-header">
                    <span class="case-name">${caseItem.name}</span>
                    <span class="case-level" style="background-color: ${
                        caseItem.level === 'P0' ? '#e74c3c' : 
                        caseItem.level === 'P1' ? '#e67e22' : 
                        caseItem.level === 'P2' ? '#f1c40f' : '#2ecc71'
                    }">${caseItem.level} (${caseItem.mode === 'gaode' ? '高德' : '通用'})</span>
                </div>
                <div class="case-details">
                    <div>${features.join(' | ')}</div>
                    <div>${caseItem.details.description}</div>
                    <div style="color:#999; font-size:0.85rem; margin-top:5px;">
                        ${caseItem.timestamp}
                    </div>
                </div>
            </div>
        `;
    });
    
    domRefs.caseListContainer.innerHTML = casesHTML;
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', init);