// config.js - 评级标准配置与静态数据

// 两种模式的配置
const RatingConfig = {
    // 通用测试标准模式
    general: {
        name: "通用测试标准",
        description: "适用于大多数软件测试场景，基于功能重要性、失效影响、使用频率和测试类型综合评定。",
        // 各等级比例提示 (通用模式比例较灵活)
        levelRatios: {
            P0: "~5-10%",
            P1: "~20-30%",
            P2: "~50-60%",
            P3: "~10-15%"
        },
        // 评级逻辑函数
        getLevel: function(selections) {
            // P0: 冒烟测试特征
            if (selections.smoke && selections.smoke.includes('blocking')) {
                return 'P0';
            }
            // P1: 高影响或高频使用
            const highImpact = selections.impact && 
                (selections.impact.includes('data_loss') || selections.impact.includes('system_crash'));
            const highFrequency = selections.frequency && selections.frequency.includes('daily');
            const isFunctional = selections.testType && selections.testType.includes('functional');
            if (highImpact || highFrequency || isFunctional) {
                return 'P1';
            }
            // P2: 异常或中断测试
            const isException = selections.testType && 
                (selections.testType.includes('exception') || selections.testType.includes('interrupt'));
            if (isException) {
                return 'P2';
            }
            // P3: 默认为非功能性测试等
            return 'P3';
        },
        // 评估维度定义
        dimensions: [
            {
                id: "smoke",
                title: "冒烟测试特征",
                criteria: [
                    { id: "blocking", text: "失败会阻塞整个测试流程（冒烟测试）" },
                    { id: "core_path", text: "验证最核心的业务主流程" },
                    { id: "none", text: "不适用（非冒烟测试）" }
                ],
                multiSelect: false // 单选框逻辑
            },
            {
                id: "impact",
                title: "失效影响严重程度",
                criteria: [
                    { id: "data_loss", text: "可能导致数据丢失/损坏" },
                    { id: "system_crash", text: "可能导致系统崩溃/无法使用" },
                    { id: "security", text: "涉及安全漏洞或权限问题" },
                    { id: "minor_issue", text: "仅影响次要功能或用户体验" }
                ],
                multiSelect: true
            },
            {
                id: "frequency",
                title: "用户使用频率",
                criteria: [
                    { id: "daily", text: "用户每日多次使用" },
                    { id: "regular", text: "用户定期使用（每周）" },
                    { id: "occasional", text: "用户偶尔使用" },
                    { id: "rare", text: "极少使用或后台功能" }
                ],
                multiSelect: true
            },
            {
                id: "testType",
                title: "测试类型与范围",
                criteria: [
                    { id: "functional", text: "主功能验证（快乐路径）" },
                    { id: "exception", text: "异常/错误场景测试" },
                    { id: "interrupt", text: "中断/配置/网络测试" },
                    { id: "non_functional", text: "性能/兼容性/安全测试" }
                ],
                multiSelect: true
            }
        ],
        // 快速模板
        templates: [
            { 
                name: "典型P0用例", 
                id: "smoke",
                selections: { smoke: ["blocking"], impact: ["system_crash"], frequency: ["daily"], testType: ["functional"] }
            },
            { 
                name: "典型P1用例", 
                id: "p1",
                selections: { smoke: [], impact: ["security"], frequency: ["daily"], testType: ["functional"] }
            },
            { 
                name: "典型P2用例", 
                id: "p2",
                selections: { smoke: [], impact: ["minor_issue"], frequency: ["occasional"], testType: ["exception"] }
            },
            { 
                name: "典型P3用例", 
                id: "p3",
                selections: { smoke: [], impact: ["minor_issue"], frequency: ["rare"], testType: ["non_functional"] }
            }
        ]
    },

    // 高德导航测试标准模式
    gaode: {
        name: "高德导航测试标准",
        description: "遵循高德官方用例优先级定义，强调核心功能覆盖与用例数量比例控制。",
        // 高德标准有明确的比例要求
        levelRatios: {
            P0: "≈5%",
            P1: "≈15%",
            P2: "≈65-70%",
            P3: "≈10-15%"
        },
        // 评级逻辑函数 (适配高德标准)
        getLevel: function(selections) {
            // P0: 核心功能场景
            if (selections.smoke && selections.smoke.includes('core_path')) {
                return 'P0';
            }
            // P1: 主干、重要分支或重要异常
            const isMainProcess = selections.testType && selections.testType.includes('main_process');
            const isImportantException = selections.testType && selections.testType.includes('important_exception');
            if (isMainProcess || isImportantException) {
                return 'P1';
            }
            // P2: 细化场景或影响较小点
            const isDetailedScene = selections.testType && selections.testType.includes('detailed_scene');
            const isMinorPoint = selections.testType && selections.testType.includes('minor_point');
            if (isDetailedScene || isMinorPoint) {
                return 'P2';
            }
            // P3: 一般异常场景 (高德定义)
            const isGeneralException = selections.testType && selections.testType.includes('general_exception');
            if (isGeneralException) {
                return 'P3';
            }
            // 默认 (根据影响和频率判断)
            const highImpact = selections.impact && 
                (selections.impact.includes('data_loss') || selections.impact.includes('system_crash'));
            if (highImpact) return 'P1';
            return 'P2'; // 高德标准中P2是主体
        },
        // 评估维度定义 (为高德标准调整)
        dimensions: [
            {
                id: "smoke",
                title: "核心功能判定",
                criteria: [
                    { id: "core_path", text: "核心功能场景（如：关键字搜索）" },
                    { id: "none", text: "非核心功能" }
                ],
                multiSelect: false
            },
            {
                id: "impact",
                title: "失效影响",
                criteria: [
                    { id: "system_crash", text: "导致核心功能瘫痪/主流程中断" },
                    { id: "security", text: "涉及重要安全问题" },
                    { id: "minor_issue", text: "对产品功能使用影响较小" }
                ],
                multiSelect: true
            },
            {
                id: "frequency",
                title: "使用频率",
                criteria: [
                    { id: "daily", text: "用户高频使用（主干功能）" },
                    { id: "regular", text: "用户定期使用" },
                    { id: "occasional", text: "用户偶尔使用（细化场景）" }
                ],
                multiSelect: true
            },
            {
                id: "testType",
                title: "测试点类型 (按高德标准)",
                criteria: [
                    { id: "main_process", text: "主干功能点（如：触发搜索）" },
                    { id: "important_branch", text: "重要分支功能点（如：预搜索）" },
                    { id: "important_exception", text: "重要异常功能点（如：无结果提醒）" },
                    { id: "detailed_scene", text: "细化功能场景（如：展示航站楼信息）" },
                    { id: "minor_point", text: "对功能使用影响较小的点" },
                    { id: "general_exception", text: "一般异常场景（如：输入超限）" }
                ],
                multiSelect: true
            }
        ],
        // 快速模板 (高德示例)
        templates: [
            { 
                name: "P0-核心搜索", 
                id: "gaode_p0",
                selections: { smoke: ["core_path"], impact: [], frequency: ["daily"], testType: ["main_process"] }
            },
            { 
                name: "P1-重要异常", 
                id: "gaode_p1",
                selections: { smoke: [], impact: ["security"], frequency: ["daily"], testType: ["important_exception"] }
            },
            { 
                name: "P2-细化场景", 
                id: "gaode_p2",
                selections: { smoke: [], impact: ["minor_issue"], frequency: ["occasional"], testType: ["detailed_scene"] }
            },
            { 
                name: "P3-一般异常", 
                id: "gaode_p3",
                selections: { smoke: [], impact: ["minor_issue"], frequency: ["occasional"], testType: ["general_exception"] }
            }
        ]
    }
};

// 等级详情定义 (两种模式共享)
const LevelDetails = {
    "P0": {
        name: "P0 - 最高优先级",
        general: {
            description: "冒烟测试用例",
            scenario: "验证版本是否具备可测性，是测试准入的门槛。典型场景：核心业务流程、主功能通路。执行策略：必须优先100%执行。"
        },
        gaode: {
            description: "核心功能场景用例",
            scenario: "属于核心功能场景，如关键字搜索、周边搜索等。数量控制在功能总用例的5%左右。"
        }
    },
    "P1": {
        name: "P1 - 高优先级",
        general: {
            description: "高优先级功能用例",
            scenario: "保障软件主体功能稳定。典型场景：基本功能测试、重要的异常和边界测试。执行策略：高频执行，是日常测试和回归测试重点。"
        },
        gaode: {
            description: "主干/重要分支/重要异常用例",
            scenario: "属于主干、重要分支或重要异常功能点，如：输入关键字、触发搜索、预搜索、无结果提醒等。数量控制在功能总用例的15%左右。"
        }
    },
    "P2": {
        name: "P2 - 中优先级",
        general: {
            description: "中优先级全面用例",
            scenario: "更全面地验证功能的各个方面。典型场景：异常场景、中断测试、配置测试、网络异常等。执行策略：在时间或资源充足时执行，用于提升测试覆盖率。"
        },
        gaode: {
            description: "细化场景或影响较小点",
            scenario: "主要是细化功能场景或对产品功能使用影响较小的点，如：搜索结果页展示航站楼信息、POI扎点居中显示等。数量控制在功能总用例的65-70%左右。"
        }
    },
    "P3": {
        name: "P3 - 低优先级",
        general: {
            description: "低优先级深入用例",
            scenario: "验证非功能性或用户不易触及的场景。典型场景：性能、压力、兼容性、极端边界、易用性测试等。执行策略：不常执行，或在发布最终版本前进行验证。"
        },
        gaode: {
            description: "一般异常场景用例",
            scenario: "把一般异常场景定义为P3优先级，如：搜索输入框超过输入上限限制输入。数量控制在功能总用例的10-15%左右。"
        }
    }
};