const fs = require('fs');

/**
 * 模组分析优化器 - 综合版
 * 结合模组数据分析和优化功能
 * 自动分析SyncContainerData数据，提取模组信息，并进行优化计算
 * 套装等级：+1(1级), +4(2级), +8(3级), +12(4级), +16(5级), +20(6级)
 */

class ModAnalyzerOptimizer {
    constructor(minTotalBonus = 8, minAttributeSum = 50) {
        // 属性名称映射
        this.partIdNames = {
            1407: '施法专注',
            1408: '攻速专注', 
            1409: '暴击专注',
            1410: '幸运专注',
            1206: '专精治疗加持',
            1205: '特攻治疗加持',
            1307: '抵御魔法',
            1308: '抵御物理',
            1110: '力量加持',
            1111: '敏捷加持',
            1112: '智力加持',
            1113: '特攻伤害加持',
            1114: '精英打击'
        };

        // 套装等级阈值
        this.setLevels = [1, 4, 8, 12, 16, 20];
        
        // 模组筛选阈值（加成总值最低要求）
        this.minTotalBonus = minTotalBonus;
        
        // 组合筛选阈值（属性总和最低要求）
        this.minAttributeSum = minAttributeSum;
        
        // 必需属性筛选（必须包含其中任意一条）
        this.requiredAttributes = ["智力加持", "特攻治疗加持"];
        
        // 排除属性筛选（包含这些属性的模组将被排除）
        this.excludedAttributes = [];
        
        // 优先属性筛选（包含这些属性的组合会获得额外加分，但不是必需的）
        this.priorityAttributes = ["智力加持", "幸运专注", "特攻治疗加持", "专精治疗加持", "攻速专注"];
        
        // 模组类型筛选（attack: 攻击模组, support: 辅助模组, defense: 守护模组）
        this.modTypes = ['support']; // 默认只筛选辅助模组
        
        // 模组品质筛选（01: 普通, 02: 高性能, 03: 卓越）
        this.modQualities = ['02','03']; // 默认只筛选高性能模组
        
        // 模组数据（将通过分析动态加载）
        this.modules = [];
        
        // 最佳组合
        this.bestCombination = null;
        this.bestScore = 0;
    }

    /**
     * 转换.dat文件为.json文件
     */
    convertDatToJson(datFile) {
        try {
            const rawData = fs.readFileSync(datFile);
            const syncContainerData = require('./algo/blueprotobuf').SyncContainerData.decode(rawData);
            const jsonFile = datFile.replace('_raw_', '_decoded_').replace('.dat', '.json');
            
            // 创建JSON数据结构，匹配analyze_mod_infos.js的格式
            const jsonData = {
                timestamp: new Date().toISOString().replace(/[:.]/g, '-'),
                playerUid: 'unknown',
                data: syncContainerData,
                metadata: {
                    bufferSize: rawData.length,
                    decodeTime: new Date().toISOString(),
                    sourceFile: datFile
                }
            };
            
            fs.writeFileSync(jsonFile, JSON.stringify(jsonData, null, 2));
            return jsonFile;
        } catch (error) {
            console.error(`❌ 转换失败: ${error.message}`);
            return null;
        }
    }

    /**
     * 生成8字符随机UID
     */
    generateUID() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < 8; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    /**
     * 构建ConfigId映射
     */
    buildConfigIdMapping(vData, configIdMapping) {
        const searchConfigIds = (obj, path = '') => {
            if (!obj || typeof obj !== 'object') return;
            
            for (const [key, value] of Object.entries(obj)) {
                const currentPath = path ? `${path}.${key}` : key;
                
                if (value && typeof value === 'object') {
                    if (value.ConfigId && value.ModNewAttr && value.ModNewAttr.ModParts) {
                        configIdMapping.set(key, value.ConfigId);
                    }
                    searchConfigIds(value, currentPath);
                }
            }
        };
        
        searchConfigIds(vData);
    }

    /**
     * 分析模组数据
     */
    analyzeModInfos(vData) {
        // 构建ConfigId映射
        const configIdMapping = new Map();
        this.buildConfigIdMapping(vData, configIdMapping);
        
        // 递归搜索ModInfos数据
        this.searchModInfosRecursively(vData, configIdMapping);
        
        // 显示筛选条件信息
        const typeNames = {
            'attack': '攻击模组',
            'support': '辅助模组', 
            'defense': '守护模组'
        };
        const qualityNames = {
            '01': '普通',
            '02': '高性能',
            '03': '卓越'
        };
        
        const selectedTypes = this.modTypes.map(t => typeNames[t]).join(', ');
        const selectedQualities = this.modQualities.map(q => qualityNames[q]).join(', ');
        
        console.log(`📊 找到 ${this.modules.length} 个符合条件的模组`);
        console.log(`🎯 筛选条件: ${selectedTypes} (${selectedQualities}品质)`);
        
        // 显示排除属性信息
        if (this.excludedAttributes.length > 0) {
            console.log(`🚫 排除属性: ${this.excludedAttributes.join(', ')}`);
        }
        
        // 显示优先属性信息
        if (this.priorityAttributes.length > 0) {
            console.log(`⭐ 优先属性: ${this.priorityAttributes.join(', ')}`);
        }
    }

    /**
     * 获取配置名称
     */
    getConfigName(configId) {
        const names = {
            5500101: '基础的攻击模组',
            5500102: '高性能的攻击模组',
            5500103: '卓越的攻击模组',
            5500201: '基础的辅助模组',
            5500202: '高性能的辅助模组',
            5500203: '卓越的辅助模组',
            5500301: '基础的守护模组',
            5500302: '高性能的守护模组',
            5500303: '卓越的守护模组'
        };
        return names[configId] || `未知模组(${configId})`;
    }

    /**
     * 检查模组是否符合类型和品质筛选条件
     */
    checkModTypeAndQuality(configId) {
        // 解析ConfigId: 5500 + 类型(01/02/03) + 品质(01/02/03)
        const typeCode = Math.floor((configId % 1000) / 100); // 获取类型代码
        const qualityCode = configId % 100; // 获取品质代码
        
        // 类型映射: 1=攻击, 2=辅助, 3=守护
        const typeMap = {
            1: 'attack',
            2: 'support', 
            3: 'defense'
        };
        
        // 品质映射: 01=普通, 02=高性能, 03=卓越
        const qualityMap = {
            1: '01',
            2: '02',
            3: '03'
        };
        
        const modType = typeMap[typeCode];
        const modQuality = qualityMap[qualityCode];
        
        // 检查类型和品质是否在筛选范围内
        const typeMatch = this.modTypes.includes(modType);
        const qualityMatch = this.modQualities.includes(modQuality);
        
        return typeMatch && qualityMatch;
    }

    /**
     * 递归搜索ModInfos数据
     */
    searchModInfosRecursively(obj, configIdMapping) {
        if (typeof obj !== 'object' || obj === null) {
            return;
        }

        // 检查当前对象是否是ModInfos数据
        if (obj.PartIds && obj.InitLinkNums && Array.isArray(obj.PartIds) && Array.isArray(obj.InitLinkNums)) {
            // 这是一个模组数据，需要找到对应的ConfigId
            // 由于我们没有直接的键名，我们需要通过其他方式找到ConfigId
            // 这里我们暂时跳过，因为我们需要更复杂的逻辑来匹配ConfigId
        }

        // 递归搜索所有子对象
        for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'object' && value !== null) {
                // 检查这个对象是否是ModInfos数据
                if (value.PartIds && value.InitLinkNums && Array.isArray(value.PartIds) && Array.isArray(value.InitLinkNums)) {
                    const configId = configIdMapping.get(key);
                    
                    // 检查模组类型和品质是否符合筛选条件
                    if (configId && this.checkModTypeAndQuality(configId)) {
                        // 计算模组的总加成值
                        const totalBonus = value.InitLinkNums.reduce((sum, val) => sum + val, 0);
                        
                        // 筛选：只保留总加成值达到阈值的模组
                        if (totalBonus >= this.minTotalBonus) {
                            // 检查排除属性筛选：如果模组包含排除属性，则跳过
                            let hasExcludedAttribute = false;
                            for (let i = 0; i < value.PartIds.length; i++) {
                                const partId = value.PartIds[i];
                                const attrName = this.partIdNames[partId] || `属性${partId}`;
                                if (this.excludedAttributes.includes(attrName)) {
                                    hasExcludedAttribute = true;
                                    break;
                                }
                            }
                            
                            if (!hasExcludedAttribute) {
                                const configName = this.getConfigName(configId);
                                
                                this.modules.push({
                                    key: this.generateUID(),
                                    configId: configId,
                                    configName: configName,
                                    partIds: value.PartIds,
                                    initLinkNums: value.InitLinkNums,
                                    successRate: value.SuccessRate || 0,
                                    totalBonus: totalBonus
                                });
                            }
                        }
                    }
                }
                
                // 继续递归搜索
                this.searchModInfosRecursively(value, configIdMapping);
            }
        }
    }

    /**
     * 计算属性总和
     */
    calculateAttributeSum(combination) {
        const attributeSum = new Map();
        
        for (const module of combination) {
            for (let i = 0; i < module.partIds.length; i++) {
                const partId = module.partIds[i];
                const value = module.initLinkNums[i];
                const attrName = this.partIdNames[partId] || `属性${partId}`;
                
                attributeSum.set(attrName, (attributeSum.get(attrName) || 0) + value);
            }
        }
        
        return Object.fromEntries(attributeSum);
    }

    /**
     * 计算套装等级
     */
    calculateSetLevels(attributeSum) {
        const setLevels = {};
        const levels = this.setLevels;
        
        for (const [attrName, totalValue] of Object.entries(attributeSum)) {
            let level = 0;
            // 使用二分查找优化套装等级计算
            let left = 0, right = levels.length - 1;
            while (left <= right) {
                const mid = Math.floor((left + right) / 2);
                if (totalValue >= levels[mid]) {
                    level = mid + 1;
                    left = mid + 1;
                } else {
                    right = mid - 1;
                }
            }
            setLevels[attrName] = {
                total: totalValue,
                level: level,
                threshold: levels[level - 1] || 0
            };
        }
        
        return setLevels;
    }

    /**
     * 计算组合得分
     */
    calculateScore(setLevels, totalAttributeSum) {
        let score = 0;
        let totalLevels = 0;
        let level6Count = 0;
        let level5Count = 0;
        
        for (const data of Object.values(setLevels)) {
            if (data.level > 0) {
                score += data.level * 10; // 每个等级10分
                totalLevels += data.level;
                
                // 统计高等级套装数量
                if (data.level === 6) level6Count++;
                else if (data.level === 5) level5Count++;
            }
        }
        
        // 巨额奖励：6级套装
        if (level6Count > 0) {
            score += level6Count * 500; // 每个6级套装额外500分
        }
        
        // 巨额奖励：5级套装
        if (level5Count > 0) {
            score += level5Count * 200; // 每个5级套装额外200分
        }
        
        // 额外奖励：多个属性达到套装
        if (totalLevels >= 15) score += 100; // 总等级达到15额外100分
        else if (totalLevels >= 10) score += 50; // 总等级达到10额外50分
        
        // 属性总值奖励：优先选择属性总值更高的组合
        score += totalAttributeSum * 5; // 每个属性点额外5分，大幅提升属性总值权重
        
        // 额外奖励：属性总值达到特定阈值时的奖励
        if (totalAttributeSum >= 70) score += 300; // 属性总值≥70额外300分
        else if (totalAttributeSum >= 65) score += 200; // 属性总值≥65额外200分
        else if (totalAttributeSum >= 60) score += 100; // 属性总值≥60额外100分
        
        return score;
    }

    /**
     * 计算优先属性奖励
     */
    calculatePriorityBonus(attributeSum) {
        let priorityBonus = 0;
        let priorityCount = 0;
        
        for (const priorityAttr of this.priorityAttributes) {
            if (attributeSum[priorityAttr] && attributeSum[priorityAttr] > 0) {
                priorityCount++;
                // 每个优先属性根据其数值给予奖励
                priorityBonus += attributeSum[priorityAttr] * 3; // 每个优先属性点额外3分
            }
        }
        
        // 额外奖励：包含多个优先属性
        if (priorityCount >= 4) priorityBonus += 150; // 包含4个以上优先属性额外150分
        else if (priorityCount >= 3) priorityBonus += 100; // 包含3个优先属性额外100分
        else if (priorityCount >= 2) priorityBonus += 50; // 包含2个优先属性额外50分
        
        return { priorityBonus, priorityCount };
    }

    /**
     * 生成所有可能的4个模组组合
     */
    generateCombinations() {
        const combinations = [];
        const n = this.modules.length;
        const modules = this.modules;
        
        // 预分配数组大小以提高性能
        const estimatedSize = Math.floor((n * (n - 1) * (n - 2) * (n - 3)) / 24);
        combinations.length = estimatedSize;
        let index = 0;
        
        // 生成所有4个模组的组合
        for (let i = 0; i < n - 3; i++) {
            for (let j = i + 1; j < n - 2; j++) {
                for (let k = j + 1; k < n - 1; k++) {
                    for (let l = k + 1; l < n; l++) {
                        combinations[index++] = [
                            modules[i],
                            modules[j],
                            modules[k],
                            modules[l]
                        ];
                    }
                }
            }
        }
        
        // 调整数组大小
        combinations.length = index;
        return combinations;
    }

    /**
     * 寻找最优组合
     */
    findOptimalCombination() {
        const combinations = this.generateCombinations();
        console.log(`📊 总共 ${combinations.length} 种可能的组合`);
        
        const startTime = Date.now();
        let validCombinations = 0;
        const total = combinations.length;
        
        // 缓存常用计算
        const minAttributeSum = this.minAttributeSum;
        const requiredAttributes = this.requiredAttributes;
        const calculateAttributeSum = this.calculateAttributeSum.bind(this);
        const calculateSetLevels = this.calculateSetLevels.bind(this);
        const calculateScore = this.calculateScore.bind(this);
        
        // 预计算每个模组的总加成值，用于快速筛选
        const moduleTotalBonuses = this.modules.map(m => m.totalBonus);
        
        for (const combination of combinations) {
            // 快速预筛选：检查4个模组的总加成值是否可能达到阈值
            let quickSum = 0;
            for (const module of combination) {
                quickSum += module.totalBonus;
            }
            if (quickSum < minAttributeSum) {
                continue; // 快速跳过
            }
            
            const attributeSum = calculateAttributeSum(combination);
            
            // 检查属性总和是否达到阈值
            let totalAttributeSum = 0;
            for (const val of Object.values(attributeSum)) {
                totalAttributeSum += val;
            }
            if (totalAttributeSum < minAttributeSum) {
                continue; // 跳过不符合条件的组合
            }
            
            // 检查必需属性筛选：必须包含"智力加持"或"特攻治疗加持"中的任意一条
            let hasRequiredAttribute = false;
            for (const requiredAttr of requiredAttributes) {
                if (attributeSum[requiredAttr] && attributeSum[requiredAttr] > 0) {
                    hasRequiredAttribute = true;
                    break;
                }
            }
            if (!hasRequiredAttribute) {
                continue; // 跳过不包含必需属性的组合
            }
            
            validCombinations++;
            const setLevels = calculateSetLevels(attributeSum);
            const baseScore = calculateScore(setLevels, totalAttributeSum);
            
            // 计算优先属性奖励
            const { priorityBonus, priorityCount } = this.calculatePriorityBonus(attributeSum);
            const totalScore = baseScore + priorityBonus;
            
            if (totalScore > this.bestScore || (totalScore === this.bestScore && totalAttributeSum > this.bestCombination?.totalAttributeSum)) {
                this.bestScore = totalScore;
                this.bestCombination = {
                    modules: combination,
                    attributeSum: attributeSum,
                    setLevels: setLevels,
                    score: totalScore,
                    baseScore: baseScore,
                    priorityBonus: priorityBonus,
                    priorityCount: priorityCount,
                    totalAttributeSum: totalAttributeSum
                };
            }
        }
        
        const endTime = Date.now();
        const duration = endTime - startTime;
        console.log(`✅ 最优组合搜索完成！有效组合: ${validCombinations}/${total} (${Math.round(validCombinations/total*100)}%) - 耗时: ${duration}ms`);
    }

    /**
     * 打印最优组合
     */
    printOptimalCombination() {
        if (!this.bestCombination) {
            console.log('❌ 未找到最优组合');
            return;
        }
        
        const { modules, attributeSum, setLevels, score, baseScore, priorityBonus, priorityCount, totalAttributeSum } = this.bestCombination;
        
        console.log('\n🏆 最优模组组合');
        console.log('='.repeat(80));
        console.log(`📊 总得分: ${score}`);
        
        // 计算高等级套装数量
        let level6Count = 0;
        let level5Count = 0;
        for (const [attrName, data] of Object.entries(setLevels)) {
            if (data.level === 6) level6Count++;
            if (data.level === 5) level5Count++;
        }
        
        if (level6Count > 0) {
            console.log(`🎉 巨额奖励: ${level6Count}个6级套装 (+${level6Count * 500}分)`);
        }
        if (level5Count > 0) {
            console.log(`🎯 巨额奖励: ${level5Count}个5级套装 (+${level5Count * 200}分)`);
        }
        
        // 显示属性总值奖励
        if (totalAttributeSum >= 70) {
            console.log(`💎 属性总值奖励: 超高属性总值 (+300分)`);
        } else if (totalAttributeSum >= 65) {
            console.log(`💎 属性总值奖励: 高属性总值 (+200分)`);
        } else if (totalAttributeSum >= 60) {
            console.log(`💎 属性总值奖励: 较高属性总值 (+100分)`);
        }
        
        // 显示优先属性奖励
        if (priorityBonus > 0) {
            console.log(`⭐ 优先属性奖励: ${priorityCount}个优先属性 (+${priorityBonus}分)`);
        }
        
        // 显示必需属性信息
        const requiredAttrInfo = [];
        for (const requiredAttr of this.requiredAttributes) {
            if (attributeSum[requiredAttr] && attributeSum[requiredAttr] > 0) {
                requiredAttrInfo.push(`${requiredAttr}+${attributeSum[requiredAttr]}`);
            }
        }
        if (requiredAttrInfo.length > 0) {
            console.log(`🎯 必需属性: ${requiredAttrInfo.join(', ')}`);
        }
        
        console.log('\n📦 选择的模组:');
        console.log('-'.repeat(40));
        
        for (const module of modules) {
            const attrDesc = module.partIds.map((partId, i) => {
                const attrName = this.partIdNames[partId] || `属性${partId}`;
                return `${attrName}+${module.initLinkNums[i]}`;
            }).join(' , ');
            
            console.log(`🔧 ${module.configName} (${module.configId})`);
            console.log(`   属性: ${attrDesc}`);
            console.log(`   总加成: +${module.totalBonus} 点`);
            console.log(`   成功率: ${module.successRate}`);
            console.log('');
        }
        
        console.log('📈 属性总和:');
        console.log('-'.repeat(40));
        for (const [attrName, total] of Object.entries(attributeSum)) {
            console.log(`   ${attrName}: +${total}`);
        }
        console.log(`   📊 总计: +${totalAttributeSum} 点`);
        
        console.log('\n🎯 套装等级:');
        console.log('-'.repeat(40));
        let hasSetBonus = false;
        for (const [attrName, data] of Object.entries(setLevels)) {
            if (data.level > 0) {
                hasSetBonus = true;
                const levelIcon = data.level === 6 ? '🔥' : data.level === 5 ? '⚡' : '✅';
                console.log(`   ${levelIcon} ${attrName}: ${data.level}级套装 (+${data.total}/${data.threshold})`);
            }
        }
        
        if (!hasSetBonus) {
            console.log('   ❌ 没有达到任何套装等级');
        }
        
        console.log('\n💡 优化建议:');
        console.log('-'.repeat(40));
        this.printOptimizationSuggestions(setLevels);
    }

    /**
     * 打印优化建议
     */
    printOptimizationSuggestions(setLevels) {
        const suggestions = [];
        
        for (const [attrName, data] of Object.entries(setLevels)) {
            if (data.level < 6) {
                const nextThreshold = this.setLevels[data.level] || 20;
                const needed = nextThreshold - data.total;
                if (needed > 0) {
                    suggestions.push(`${attrName} 需要 +${needed} 达到${data.level + 1}级套装`);
                }
            }
        }
        
        if (suggestions.length > 0) {
            suggestions.forEach(suggestion => console.log(`   💭 ${suggestion}`));
        } else {
            console.log('   ✅ 所有属性都已达到最高套装等级！');
        }
    }

    /**
     * 分析目录中的文件
     */
    analyzeDirectory(directory = '.') {
        // 查找并转换.dat文件
        const files = fs.readdirSync(directory);
        const datFiles = files.filter(file => 
            file.includes('SyncContainerData_raw_') && file.endsWith('.dat')
        );

        if (datFiles.length === 0) {
            console.error('❌ 未找到SyncContainerData_raw_*.dat文件');
            return false;
        }

        // 转换所有.dat文件
        for (const datFile of datFiles) {
            const jsonFile = datFile.replace('_raw_', '_decoded_').replace('.dat', '.json');
            this.convertDatToJson(datFile);
        }
        
        // 使用最后一个转换的文件进行分析
        const datFile = datFiles[datFiles.length - 1];
        const jsonFile = datFile.replace('_raw_', '_decoded_').replace('.dat', '.json');

        // 读取JSON文件
        try {
            const data = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
            
            // 处理不同的数据结构
            let vData;
            if (data.data && data.data.VData) {
                vData = data.data.VData;
            } else if (data.VData) {
                vData = data.VData;
            } else {
                console.error('❌ 数据结构不正确，缺少 VData');
                return false;
            }
            
            // 分析模组数据
            this.analyzeModInfos(vData);
            
            if (this.modules.length === 0) {
                console.error('❌ 未找到任何辅助模组数据');
                return false;
            }
            
            // 进行优化计算
            this.findOptimalCombination();
            this.printOptimalCombination();
            
            return true;
            
        } catch (error) {
            console.error(`❌ 读取JSON文件失败: ${error.message}`);
            return false;
        }
    }

    /**
     * 转换单个.dat文件
     */
    convertSingleDat(datFile) {
        const jsonFile = this.convertDatToJson(datFile);
        if (jsonFile) {
            console.log(`✅ 转换完成: ${jsonFile}`);
        }
    }

    /**
     * 运行优化（兼容旧版本）
     */
    run() {
        return this.analyzeDirectory('.');
    }
}

// 主函数
function main() {
    const args = process.argv.slice(2);
    let minTotalBonus = 12; // 默认模组筛选阈值
    let minAttributeSum = 55; // 降低组合筛选阈值，寻找更多高属性总值组合
    let excludedAttributes = []; // 排除属性列表
    let priorityAttributes = ["智力加持", "幸运专注", "特攻治疗加持", "专精治疗加持", "攻速专注"]; // 优先属性列表
    let modTypes = ['support']; // 默认筛选辅助模组
    let modQualities = ['02','03']; // 默认筛选高性能模组
    
    // 解析命令行参数
    if (args.includes('--threshold') && args[args.indexOf('--threshold') + 1]) {
        const thresholdIndex = args.indexOf('--threshold');
        minTotalBonus = parseInt(args[thresholdIndex + 1]);
        if (isNaN(minTotalBonus) || minTotalBonus < 0) {
            console.error('❌ 模组筛选阈值必须是大于等于0的整数');
            return;
        }
    }
    
    if (args.includes('--min-sum') && args[args.indexOf('--min-sum') + 1]) {
        const minSumIndex = args.indexOf('--min-sum');
        minAttributeSum = parseInt(args[minSumIndex + 1]);
        if (isNaN(minAttributeSum) || minAttributeSum < 0) {
            console.error('❌ 组合筛选阈值必须是大于等于0的整数');
            return;
        }
    }
    
    if (args.includes('--exclude') && args[args.indexOf('--exclude') + 1]) {
        const excludeIndex = args.indexOf('--exclude');
        const excludeStr = args[excludeIndex + 1];
        excludedAttributes = excludeStr.split(',').map(attr => attr.trim()).filter(attr => attr.length > 0);
    }
    
    if (args.includes('--priority') && args[args.indexOf('--priority') + 1]) {
        const priorityIndex = args.indexOf('--priority');
        const priorityStr = args[priorityIndex + 1];
        priorityAttributes = priorityStr.split(',').map(attr => attr.trim()).filter(attr => attr.length > 0);
    }
    
    if (args.includes('--types') && args[args.indexOf('--types') + 1]) {
        const typesIndex = args.indexOf('--types');
        const typesStr = args[typesIndex + 1];
        modTypes = typesStr.split(',').map(type => type.trim()).filter(type => type.length > 0);
        
        // 验证模组类型
        const validTypes = ['attack', 'support', 'defense'];
        for (const type of modTypes) {
            if (!validTypes.includes(type)) {
                console.error(`❌ 无效的模组类型: ${type}。有效类型: ${validTypes.join(', ')}`);
                return;
            }
        }
    }
    
    if (args.includes('--qualities') && args[args.indexOf('--qualities') + 1]) {
        const qualitiesIndex = args.indexOf('--qualities');
        const qualitiesStr = args[qualitiesIndex + 1];
        modQualities = qualitiesStr.split(',').map(quality => quality.trim()).filter(quality => quality.length > 0);
        
        // 验证模组品质
        const validQualities = ['01', '02', '03'];
        for (const quality of modQualities) {
            if (!validQualities.includes(quality)) {
                console.error(`❌ 无效的模组品质: ${quality}。有效品质: ${validQualities.join(', ')}`);
                return;
            }
        }
    }
    
    const analyzer = new ModAnalyzerOptimizer(minTotalBonus, minAttributeSum);
    
    // 设置筛选条件
    if (excludedAttributes.length > 0) {
        analyzer.excludedAttributes = excludedAttributes;
    }
    if (priorityAttributes.length > 0) {
        analyzer.priorityAttributes = priorityAttributes;
    }
    analyzer.modTypes = modTypes;
    analyzer.modQualities = modQualities;
    
    if (args.length === 0 || 
        (args.length === 2 && (args.includes('--threshold') || args.includes('--min-sum') || args.includes('--exclude') || args.includes('--priority') || args.includes('--types') || args.includes('--qualities'))) ||
        (args.length >= 4)) {
        // 默认分析当前目录
        analyzer.analyzeDirectory('.');
    } else if (args[0] === '--convert' && args[1]) {
        // 转换指定的.dat文件
        analyzer.convertSingleDat(args[1]);
    } else if (args[0] === '--dir' && args[1]) {
        // 分析指定目录
        analyzer.analyzeDirectory(args[1]);
    } else {
        console.log('📖 使用方法:');
        console.log('  node mod_analyzer_optimizer.js                                    # 分析当前目录');
        console.log('  node mod_analyzer_optimizer.js --threshold <数值>                 # 设置模组筛选阈值');
        console.log('  node mod_analyzer_optimizer.js --min-sum <数值>                   # 设置组合筛选阈值');
        console.log('  node mod_analyzer_optimizer.js --exclude <属性1,属性2,...>        # 设置排除属性');
        console.log('  node mod_analyzer_optimizer.js --priority <属性1,属性2,...>       # 设置优先属性');
        console.log('  node mod_analyzer_optimizer.js --types <类型1,类型2,...>          # 设置模组类型');
        console.log('  node mod_analyzer_optimizer.js --qualities <品质1,品质2,...>      # 设置模组品质');
        console.log('  node mod_analyzer_optimizer.js --dir <目录>                      # 分析指定目录');
        console.log('  node mod_analyzer_optimizer.js --convert <dat文件>               # 转换.dat文件');
        console.log('');
        console.log('📋 参数说明:');
        console.log('  --threshold <数值>  设置模组筛选阈值，只保留总加成值≥该值的模组 (默认: 12)');
        console.log('  --min-sum <数值>    设置组合筛选阈值，只保留属性总和≥该值的组合 (默认: 55)');
        console.log('  --exclude <属性>    设置排除属性，包含这些属性的模组将被排除');
        console.log('  --priority <属性>  设置优先属性，包含这些属性的组合会获得额外加分');
        console.log('  --types <类型>     设置模组类型: attack(攻击), support(辅助), defense(守护)');
        console.log('  --qualities <品质> 设置模组品质: 01(普通), 02(高性能), 03(卓越)');
        console.log('  --dir <目录>        指定要分析的目录路径');
        console.log('  --convert <dat文件> 转换指定的.dat文件为.json文件');
        console.log('');
        console.log('📋 可用属性:');
        console.log('  施法专注, 攻速专注, 暴击专注, 幸运专注, 专精治疗加持, 特攻治疗加持');
        console.log('  抵御魔法, 抵御物理, 力量加持, 敏捷加持, 智力加持, 特攻伤害加持, 精英打击');
        console.log('');
        console.log('💡 使用示例:');
        console.log('  node mod_analyzer_optimizer.js --types support,attack --qualities 02,03');
        console.log('  node mod_analyzer_optimizer.js --types defense --qualities 01,02,03');
        console.log('  node mod_analyzer_optimizer.js --types attack,support,defense --qualities 03');
        console.log('  node mod_analyzer_optimizer.js --priority "智力加持,幸运专注" --types support');
        console.log('  node mod_analyzer_optimizer.js --priority "特攻治疗加持,专精治疗加持" --exclude "力量加持"');
    }
}

// 如果直接运行此文件
if (require.main === module) {
    main();
}

module.exports = ModAnalyzerOptimizer;
