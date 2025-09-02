/**
 * 模组分析优化器 - 组合优化服务
 */
const CalculationService = require('./CalculationService');

class CombinationOptimizerService {
    constructor() {
        this.calculationService = new CalculationService();
        this.minAttributeSum = 50;
        this.requiredAttributes = ["智力加持", "特攻治疗加持"];
        this.priorityAttributes = ["智力加持", "幸运专注", "特攻治疗加持", "专精治疗加持", "攻速专注"];
    }

    /**
     * 设置优化参数
     */
    setOptimizationParams(params) {
        if (params.minAttributeSum) this.minAttributeSum = params.minAttributeSum;
        if (params.requiredAttributes) this.requiredAttributes = params.requiredAttributes;
        if (params.priorityAttributes) this.priorityAttributes = params.priorityAttributes;
    }

    /**
     * 生成所有可能的4个模组组合
     */
    generateCombinations(modules) {
        const combinations = [];
        const n = modules.length;
        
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
     * 检查组合是否包含必需属性
     */
    hasRequiredAttributes(attributeSum) {
        for (const requiredAttr of this.requiredAttributes) {
            if (attributeSum[requiredAttr] && attributeSum[requiredAttr] > 0) {
                return true;
            }
        }
        return false;
    }

    /**
     * 快速预筛选组合
     */
    quickPreFilter(combination) {
        // 快速预筛选：检查4个模组的总加成值是否可能达到阈值
        let quickSum = 0;
        for (const module of combination) {
            quickSum += module.totalBonus;
        }
        return quickSum >= this.minAttributeSum;
    }

    /**
     * 寻找最优组合
     */
    findOptimalCombination(modules) {
        const combinations = this.generateCombinations(modules);
        console.log(`📊 总共 ${combinations.length} 种可能的组合`);
        
        const startTime = Date.now();
        let validCombinations = 0;
        const total = combinations.length;
        
        let bestScore = 0;
        let bestCombination = null;
        
        // 缓存常用计算
        const minAttributeSum = this.minAttributeSum;
        const requiredAttributes = this.requiredAttributes;
        const calculateAttributeSum = this.calculationService.calculateAttributeSum.bind(this.calculationService);
        const calculateSetLevels = this.calculationService.calculateSetLevels.bind(this.calculationService);
        const calculateScore = this.calculationService.calculateScore.bind(this.calculationService);
        const calculatePriorityBonus = this.calculationService.calculatePriorityBonus.bind(this.calculationService);
        
        for (const combination of combinations) {
            // 快速预筛选
            if (!this.quickPreFilter(combination)) {
                continue;
            }
            
            const attributeSum = calculateAttributeSum(combination);
            
            // 检查属性总和是否达到阈值
            let totalAttributeSum = 0;
            for (const val of Object.values(attributeSum)) {
                totalAttributeSum += val;
            }
            if (totalAttributeSum < minAttributeSum) {
                continue;
            }
            
            // 检查必需属性筛选
            if (!this.hasRequiredAttributes(attributeSum)) {
                continue;
            }
            
            validCombinations++;
            const setLevels = calculateSetLevels(attributeSum);
            const baseScore = calculateScore(setLevels, totalAttributeSum);
            
            // 计算优先属性奖励
            const { priorityBonus, priorityCount } = calculatePriorityBonus(attributeSum, this.priorityAttributes);
            const totalScore = baseScore + priorityBonus;
            
            if (totalScore > bestScore || (totalScore === bestScore && totalAttributeSum > bestCombination?.totalAttributeSum)) {
                bestScore = totalScore;
                bestCombination = {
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
        
        return bestCombination;
    }

    /**
     * 获取前N个最优组合
     */
    getTopCombinations(modules, count = 10) {
        try {
            const combinations = [];
            
            if (modules.length < 4) {
                console.log('[DEBUG] 模组数量不足4个，无法生成组合');
                return [];
            }
            
            // 生成所有可能的4模组组合
            const allCombinations = this.generateCombinations(modules);
            console.log(`[DEBUG] 总模组数量: ${modules.length}`);
            console.log(`[DEBUG] 生成的有效组合数量: ${allCombinations.length}`);
            
            for (const combination of allCombinations) {
                try {
                    // 计算组合得分
                    const attributeSum = this.calculationService.calculateAttributeSum(combination);
                    const totalAttributeSum = Object.values(attributeSum).reduce((sum, value) => sum + value, 0);
                    const setLevels = this.calculationService.calculateSetLevels(attributeSum);
                    const score = this.calculationService.calculateScore(setLevels, totalAttributeSum);
                    
                    // 检查筛选条件
                    if (totalAttributeSum >= this.minAttributeSum) {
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
                    attributes: module.getAttributeDescriptions(),
                    totalBonus: module.totalBonus,
                    successRate: module.successRate
                }))
            }));
        } catch (error) {
            console.error('[ERROR] getTopCombinations 函数出错:', error);
            return [];
        }
    }
}

module.exports = CombinationOptimizerService;
