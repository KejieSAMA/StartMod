const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ModAnalyzerOptimizer = require('./src/ModAnalyzerOptimizer');

const app = express();
const port = process.env.PORT || 3001;

// 中间件配置
app.use(express.json());
app.use(express.static('.'));

// 配置文件上传
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});

const upload = multer({ 
    storage: storage,
    fileFilter: function (req, file, cb) {
        if (file.mimetype === 'application/octet-stream' || 
            file.originalname.endsWith('.dat') ||
            file.originalname.endsWith('.json')) {
            cb(null, true);
        } else {
            cb(new Error('只支持 .dat 和 .json 文件'));
        }
    }
});

// 确保上传目录存在
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

// 路由
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'demo.html'));
});

app.get('/analyzer', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// API 接口：分析模组数据
app.post('/api/analyze', upload.single('dataFile'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '请上传数据文件' });
        }

        const {
            threshold = 12,
            minSum = 55,
            types = ['support'],
            qualities = ['02', '03'],
            excludeAttributes = [],
            priorityAttributes = ['智力加持', '幸运专注', '特攻治疗加持', '专精治疗加持', '攻速专注']
        } = req.body;

        // 确保数组类型正确
        const modTypes = typeof types === 'string' ? types.split(',').filter(t => t.trim()) : (Array.isArray(types) ? types : ['support']);
        const modQualities = typeof qualities === 'string' ? qualities.split(',').filter(q => q.trim()) : (Array.isArray(qualities) ? qualities : ['02', '03']);
        const excludeAttrs = typeof excludeAttributes === 'string' ? excludeAttributes.split(',').filter(a => a.trim()) : (Array.isArray(excludeAttributes) ? excludeAttributes : []);
        const priorityAttrs = typeof priorityAttributes === 'string' ? priorityAttributes.split(',').filter(a => a.trim()) : (Array.isArray(priorityAttributes) ? priorityAttributes : ['智力加持', '幸运专注', '特攻治疗加持', '专精治疗加持', '攻速专注']);

        // 创建分析器实例
        const analyzer = new ModAnalyzerOptimizer(
            parseInt(threshold), 
            parseInt(minSum)
        );

        // 设置筛选条件
        analyzer.excludedAttributes = excludeAttrs;
        analyzer.priorityAttributes = priorityAttrs;
        analyzer.modTypes = modTypes;
        analyzer.modQualities = modQualities;

        // 分析文件
        const filePath = req.file.path;
        let success = false;

        if (req.file.originalname.endsWith('.dat')) {
            // 转换 .dat 文件
            const jsonFile = analyzer.convertDatToJson(filePath);
            if (jsonFile) {
                success = await analyzeJsonFile(analyzer, jsonFile);
            }
        } else if (req.file.originalname.endsWith('.json')) {
            // 直接分析 .json 文件
            success = await analyzeJsonFile(analyzer, filePath);
        }

        if (success && analyzer.bestCombination) {
            // 格式化结果
            const result = formatAnalysisResult(analyzer);
            const topCombinations = getTopCombinations(analyzer, 10);
            res.json({ 
                success: true, 
                result,
                topCombinations 
            });
        } else {
            res.json({ 
                success: false, 
                error: '未找到符合条件的模组组合' 
            });
        }

        // 清理上传的文件
        fs.unlinkSync(filePath);

    } catch (error) {
        console.error('分析错误:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 分析 JSON 文件的辅助函数
async function analyzeJsonFile(analyzer, jsonFile) {
    try {
        const data = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
        
        let vData;
        if (data.data && data.data.VData) {
            vData = data.data.VData;
        } else if (data.VData) {
            vData = data.VData;
        } else {
            throw new Error('数据结构不正确，缺少 VData');
        }
        
        analyzer.analyzeModInfos(vData);
        
        if (analyzer.modules.length === 0) {
            throw new Error('未找到任何符合条件的模组数据');
        }
        
        analyzer.findOptimalCombination();
        return true;
        
    } catch (error) {
        console.error('JSON 文件分析错误:', error);
        return false;
    }
}

// 获取前N个最优组合
function getTopCombinations(analyzer, count) {
    try {
        const combinations = [];
        
        // 生成所有可能的4模组组合
        const modules = analyzer.modules;
        console.log(`[DEBUG] 总模组数量: ${modules.length}`);
        
        if (modules.length < 4) {
            console.log('[DEBUG] 模组数量不足4个，无法生成组合');
            return [];
        }
        
        for (let i = 0; i < modules.length - 3; i++) {
            for (let j = i + 1; j < modules.length - 2; j++) {
                for (let k = j + 1; k < modules.length - 1; k++) {
                    for (let l = k + 1; l < modules.length; l++) {
                        const combination = [modules[i], modules[j], modules[k], modules[l]];
                        
                        try {
                            // 计算组合得分
                            const attributeSum = analyzer.calculateAttributeSum(combination);
                            const totalAttributeSum = Object.values(attributeSum).reduce((sum, value) => sum + value, 0);
                            const setLevels = analyzer.calculateSetLevels(attributeSum);
                            const score = analyzer.calculateScore(setLevels, totalAttributeSum);
                            
                            // 检查筛选条件
                            if (totalAttributeSum >= analyzer.minAttributeSum) {
                                combinations.push({
                                    modules: combination,
                                    score: score,
                                    totalAttributeSum: totalAttributeSum
                                });
                            }
                        } catch (error) {
                            console.log(`[DEBUG] 计算组合得分时出错: ${error.message}`);
                        }
                    }
                }
            }
        }
        
        console.log(`[DEBUG] 生成的有效组合数量: ${combinations.length}`);
        
        // 按得分排序并返回前N个
        const sortedCombinations = combinations
            .sort((a, b) => b.score - a.score)
            .slice(0, count);
            
        console.log(`[DEBUG] 返回前${count}个组合`);
        
        return sortedCombinations.map((combo, index) => ({
            rank: index + 1,
            score: combo.score,
            totalAttributeSum: combo.totalAttributeSum,
            modules: combo.modules.map(module => ({
                key: module.key,
                configName: module.configName,
                configId: module.configId,
                attributes: module.partIds.map((partId, i) => {
                    const attrName = analyzer.partIdNames[partId] || `属性${partId}`;
                    return `${attrName}+${module.initLinkNums[i]}`;
                }),
                totalBonus: module.totalBonus,
                successRate: module.successRate
            }))
        }));
    } catch (error) {
        console.error('[ERROR] getTopCombinations 函数出错:', error);
        return [];
    }
}

// 格式化分析结果
function formatAnalysisResult(analyzer) {
    const { modules, attributeSum, setLevels, score, baseScore, priorityBonus, priorityCount, totalAttributeSum } = analyzer.bestCombination;
    
    // 格式化模组信息
    const formattedModules = modules.map(module => ({
        key: module.key,
        configName: module.configName,
        configId: module.configId,
        attributes: module.partIds.map((partId, i) => {
            const attrName = analyzer.partIdNames[partId] || `属性${partId}`;
            return `${attrName}+${module.initLinkNums[i]}`;
        }),
        totalBonus: module.totalBonus,
        successRate: module.successRate
    }));

    // 计算套装等级统计
    let level6Count = 0, level5Count = 0, level4Count = 0;
    for (const data of Object.values(setLevels)) {
        if (data.level === 6) level6Count++;
        else if (data.level === 5) level5Count++;
        else if (data.level === 4) level4Count++;
    }

    return {
        score,
        baseScore,
        priorityBonus,
        priorityCount,
        totalAttributeSum,
        modules: formattedModules,
        attributeSum,
        setLevels,
        level6Count,
        level5Count,
        level4Count,
        analysisInfo: {
            totalModules: analyzer.modules.length,
            validCombinations: '计算中...',
            filterConditions: {
                threshold: analyzer.minTotalBonus,
                minSum: analyzer.minAttributeSum,
                types: analyzer.modTypes,
                qualities: analyzer.modQualities,
                excludedAttributes: analyzer.excludedAttributes,
                priorityAttributes: analyzer.priorityAttributes
            }
        }
    };
}

// 错误处理中间件
app.use((error, req, res, next) => {
    console.error('服务器错误:', error);
    res.status(500).json({ 
        success: false, 
        error: error.message 
    });
});

// 启动服务器
app.listen(port, () => {
    console.log(`🚀 模组分析优化器服务器已启动`);
    console.log(`📱 访问地址: http://localhost:${port}`);
    console.log(`📁 上传目录: ${path.join(__dirname, 'uploads')}`);
});

module.exports = app;
