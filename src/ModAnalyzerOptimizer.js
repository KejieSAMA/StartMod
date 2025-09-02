/**
 * 模组分析优化器 - 主类
 * 整合所有服务，提供统一的接口
 */
const fs = require('fs');
const ModuleFilterService = require('./services/ModuleFilterService');
const CombinationOptimizerService = require('./services/CombinationOptimizerService');
const { convertDatToJson, findDatFiles } = require('./utils/helpers');
const { DEFAULT_CONFIG } = require('./config/constants');

class ModAnalyzerOptimizer {
    constructor(minTotalBonus = DEFAULT_CONFIG.MIN_TOTAL_BONUS, minAttributeSum = DEFAULT_CONFIG.MIN_ATTRIBUTE_SUM) {
        // 初始化服务
        this.moduleFilterService = new ModuleFilterService();
        this.combinationOptimizerService = new CombinationOptimizerService();
        
        // 设置基本参数
        this.moduleFilterService.setFilterConditions({
            minTotalBonus: minTotalBonus
        });
        
        this.combinationOptimizerService.setOptimizationParams({
            minAttributeSum: minAttributeSum
        });
        
        // 模组数据
        this.modules = [];
        
        // 最佳组合
        this.bestCombination = null;
        this.bestScore = 0;
    }

    /**
     * 设置筛选条件
     */
    setFilterConditions(conditions) {
        this.moduleFilterService.setFilterConditions(conditions);
    }

    /**
     * 设置优化参数
     */
    setOptimizationParams(params) {
        this.combinationOptimizerService.setOptimizationParams(params);
    }

    /**
     * 转换.dat文件为.json文件
     */
    convertDatToJson(datFile) {
        return convertDatToJson(datFile);
    }

    /**
     * 分析模组数据
     */
    analyzeModInfos(vData) {
        // 使用模组筛选服务分析数据
        this.modules = this.moduleFilterService.analyzeModInfos(vData);
        
        // 显示优先属性信息
        if (this.combinationOptimizerService.priorityAttributes.length > 0) {
            console.log(`⭐ 优先属性: ${this.combinationOptimizerService.priorityAttributes.join(', ')}`);
        }
        
        return this.modules;
    }

    /**
     * 寻找最优组合
     */
    findOptimalCombination() {
        if (this.modules.length === 0) {
            console.error('❌ 没有可用的模组数据');
            return null;
        }

        // 使用组合优化服务寻找最优组合
        this.bestCombination = this.combinationOptimizerService.findOptimalCombination(this.modules);
        
        if (this.bestCombination) {
            this.bestScore = this.bestCombination.score;
        }
        
        return this.bestCombination;
    }

    /**
     * 获取前N个最优组合
     */
    getTopCombinations(count = 10) {
        return this.combinationOptimizerService.getTopCombinations(this.modules, count);
    }

    /**
     * 分析目录中的文件
     */
    analyzeDirectory(directory = '.') {
        // 查找并转换.dat文件
        const datFiles = findDatFiles(directory);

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
                console.error('❌ 未找到任何符合条件的模组数据');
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
        for (const requiredAttr of this.combinationOptimizerService.requiredAttributes) {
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
                const attrName = this.moduleFilterService.getAttributeName(partId);
                return `${attrName}+${module.initLinkNums[i]}`;
            }).join(' , ');
            
            console.log(`🔧 ${module.configName} [${module.key}]`);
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
        const { SET_LEVELS } = require('./config/constants');
        
        for (const [attrName, data] of Object.entries(setLevels)) {
            if (data.level < 6) {
                const nextThreshold = SET_LEVELS[data.level] || 20;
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
     * 运行优化（兼容旧版本）
     */
    run() {
        return this.analyzeDirectory('.');
    }

    // 兼容性属性访问器
    get partIdNames() {
        const { PART_ID_NAMES } = require('./config/constants');
        return PART_ID_NAMES;
    }

    get modTypes() {
        return this.moduleFilterService.modTypes;
    }

    get modQualities() {
        return this.moduleFilterService.modQualities;
    }

    get excludedAttributes() {
        return this.moduleFilterService.excludedAttributes;
    }

    get priorityAttributes() {
        return this.combinationOptimizerService.priorityAttributes;
    }

    get minTotalBonus() {
        return this.moduleFilterService.minTotalBonus;
    }

    get minAttributeSum() {
        return this.combinationOptimizerService.minAttributeSum;
    }
}

module.exports = ModAnalyzerOptimizer;
