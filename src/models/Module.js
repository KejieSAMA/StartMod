/**
 * 模组数据模型
 */
const { generateUID } = require('../utils/helpers');

class Module {
    constructor(configId, configName, partIds, initLinkNums, successRate = 0) {
        this.key = generateUID();
        this.configId = configId;
        this.configName = configName;
        this.partIds = partIds;
        this.initLinkNums = initLinkNums;
        this.successRate = successRate;
        this.totalBonus = this.calculateTotalBonus();
    }

    /**
     * 计算模组总加成值
     */
    calculateTotalBonus() {
        return this.initLinkNums.reduce((sum, val) => sum + val, 0);
    }

    /**
     * 检查模组是否包含指定属性
     */
    hasAttribute(attributeName) {
        return this.partIds.some(partId => {
            const attrName = this.getAttributeName(partId);
            return attrName === attributeName;
        });
    }

    /**
     * 获取属性名称
     */
    getAttributeName(partId) {
        const { PART_ID_NAMES } = require('../config/constants');
        return PART_ID_NAMES[partId] || `属性${partId}`;
    }

    /**
     * 获取属性描述列表
     */
    getAttributeDescriptions() {
        return this.partIds.map((partId, i) => {
            const attrName = this.getAttributeName(partId);
            return `${attrName}+${this.initLinkNums[i]}`;
        });
    }

    /**
     * 转换为JSON对象
     */
    toJSON() {
        return {
            key: this.key,
            configId: this.configId,
            configName: this.configName,
            partIds: this.partIds,
            initLinkNums: this.initLinkNums,
            successRate: this.successRate,
            totalBonus: this.totalBonus,
            attributes: this.getAttributeDescriptions()
        };
    }

    /**
     * 从原始数据创建模组实例
     */
    static fromRawData(configId, configName, rawData) {
        return new Module(
            configId,
            configName,
            rawData.PartIds || [],
            rawData.InitLinkNums || [],
            rawData.SuccessRate || 0
        );
    }
}

module.exports = Module;
