/**
 * 模组分析优化器 - 计算服务
 */
const { SET_LEVELS } = require('../config/constants');

class CalculationService {
    constructor() {
        this.setLevels = SET_LEVELS;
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
                const attrName = this.getAttributeName(partId);
                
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
        
        for (const [attrName, totalValue] of Object.entries(attributeSum)) {
            const level = this.findSetLevel(totalValue);
            setLevels[attrName] = {
                total: totalValue,
                level: level,
                threshold: this.setLevels[level - 1] || 0
            };
        }
        
        return setLevels;
    }

    /**
     * 查找套装等级
     */
    findSetLevel(totalValue) {
        let level = 0;
        let left = 0, right = this.setLevels.length - 1;
        
        while (left <= right) {
            const mid = Math.floor((left + right) / 2);
            if (totalValue >= this.setLevels[mid]) {
                level = mid + 1;
                left = mid + 1;
            } else {
                right = mid - 1;
            }
        }
        
        return level;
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
    calculatePriorityBonus(attributeSum, priorityAttributes) {
        let priorityBonus = 0;
        let priorityCount = 0;
        
        for (const priorityAttr of priorityAttributes) {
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
     * 获取属性名称
     */
    getAttributeName(partId) {
        const { PART_ID_NAMES } = require('../config/constants');
        return PART_ID_NAMES[partId] || `属性${partId}`;
    }
}

module.exports = CalculationService;
