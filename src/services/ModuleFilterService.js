/**
 * 模组分析优化器 - 模组筛选服务
 */
const { MOD_TYPE_MAP, MOD_QUALITY_MAP, MOD_TYPE_NAMES, MOD_QUALITY_NAMES } = require('../config/constants');
const Module = require('../models/Module');
const { getConfigName, buildConfigIdMapping } = require('../utils/helpers');

class ModuleFilterService {
    constructor() {
        this.modTypes = ['support'];
        this.modQualities = ['02', '03'];
        this.excludedAttributes = [];
        this.requiredAttributes = ["智力加持", "特攻治疗加持"];
        this.minTotalBonus = 8;
    }

    /**
     * 设置筛选条件
     */
    setFilterConditions(conditions) {
        if (conditions.modTypes) this.modTypes = conditions.modTypes;
        if (conditions.modQualities) this.modQualities = conditions.modQualities;
        if (conditions.excludedAttributes) this.excludedAttributes = conditions.excludedAttributes;
        if (conditions.requiredAttributes) this.requiredAttributes = conditions.requiredAttributes;
        if (conditions.minTotalBonus) this.minTotalBonus = conditions.minTotalBonus;
    }

    /**
     * 检查模组是否符合类型和品质筛选条件
     */
    checkModTypeAndQuality(configId) {
        // 解析ConfigId: 5500 + 类型(01/02/03) + 品质(01/02/03)
        const typeCode = Math.floor((configId % 1000) / 100); // 获取类型代码
        const qualityCode = configId % 100; // 获取品质代码
        
        const modType = MOD_TYPE_MAP[typeCode];
        const modQuality = MOD_QUALITY_MAP[qualityCode];
        
        // 检查类型和品质是否在筛选范围内
        const typeMatch = this.modTypes.includes(modType);
        const qualityMatch = this.modQualities.includes(modQuality);
        
        return typeMatch && qualityMatch;
    }

    /**
     * 检查模组是否包含排除属性
     */
    hasExcludedAttributes(module) {
        for (let i = 0; i < module.partIds.length; i++) {
            const partId = module.partIds[i];
            const attrName = this.getAttributeName(partId);
            if (this.excludedAttributes.includes(attrName)) {
                return true;
            }
        }
        return false;
    }

    /**
     * 检查模组是否满足基本筛选条件
     */
    meetsBasicCriteria(module) {
        // 检查总加成值是否达到阈值
        if (module.totalBonus < this.minTotalBonus) {
            return false;
        }

        // 检查是否包含排除属性
        if (this.hasExcludedAttributes(module)) {
            return false;
        }

        return true;
    }

    /**
     * 分析模组数据
     */
    analyzeModInfos(vData) {
        // 构建ConfigId映射
        const configIdMapping = new Map();
        buildConfigIdMapping(vData, configIdMapping);
        
        // 递归搜索ModInfos数据
        const modules = this.searchModInfosRecursively(vData, configIdMapping);
        
        // 显示筛选条件信息
        this.displayFilterInfo(modules.length);
        
        return modules;
    }

    /**
     * 递归搜索ModInfos数据
     */
    searchModInfosRecursively(obj, configIdMapping) {
        const modules = [];

        const searchRecursively = (obj) => {
            if (typeof obj !== 'object' || obj === null) {
                return;
            }

            // 递归搜索所有子对象
            for (const [key, value] of Object.entries(obj)) {
                if (typeof value === 'object' && value !== null) {
                    // 检查这个对象是否是ModInfos数据
                    if (value.PartIds && value.InitLinkNums && Array.isArray(value.PartIds) && Array.isArray(value.InitLinkNums)) {
                        const configId = configIdMapping.get(key);
                        
                        // 检查模组类型和品质是否符合筛选条件
                        if (configId && this.checkModTypeAndQuality(configId)) {
                            // 创建模组实例
                            const configName = getConfigName(configId);
                            const module = Module.fromRawData(configId, configName, value);
                            
                            // 检查是否满足基本筛选条件
                            if (this.meetsBasicCriteria(module)) {
                                modules.push(module);
                            }
                        }
                    }
                    
                    // 继续递归搜索
                    searchRecursively(value);
                }
            }
        };

        searchRecursively(obj);
        return modules;
    }

    /**
     * 显示筛选条件信息
     */
    displayFilterInfo(moduleCount) {
        const selectedTypes = this.modTypes.map(t => MOD_TYPE_NAMES[t]).join(', ');
        const selectedQualities = this.modQualities.map(q => MOD_QUALITY_NAMES[q]).join(', ');
        
        console.log(`📊 找到 ${moduleCount} 个符合条件的模组`);
        console.log(`🎯 筛选条件: ${selectedTypes} (${selectedQualities}品质)`);
        
        // 显示排除属性信息
        if (this.excludedAttributes.length > 0) {
            console.log(`🚫 排除属性: ${this.excludedAttributes.join(', ')}`);
        }
    }

    /**
     * 获取属性名称
     */
    getAttributeName(partId) {
        const { PART_ID_NAMES } = require('../config/constants');
        return PART_ID_NAMES[partId] || `属性${partId}`;
    }
}

module.exports = ModuleFilterService;
