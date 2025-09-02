/**
 * 模组分析优化器 - 工具函数
 */
const fs = require('fs');
const { CONFIG_ID_NAMES } = require('../config/constants');

/**
 * 生成8字符随机UID
 */
function generateUID() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

/**
 * 获取配置名称
 */
function getConfigName(configId) {
    return CONFIG_ID_NAMES[configId] || `未知模组(${configId})`;
}

/**
 * 转换.dat文件为.json文件
 */
function convertDatToJson(datFile) {
    try {
        const rawData = fs.readFileSync(datFile);
        const syncContainerData = require('../../algo/blueprotobuf').SyncContainerData.decode(rawData);
        const jsonFile = datFile.replace('_raw_', '_decoded_').replace('.dat', '.json');
        
        // 创建JSON数据结构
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
 * 构建ConfigId映射
 */
function buildConfigIdMapping(vData, configIdMapping) {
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
 * 二分查找套装等级
 */
function findSetLevel(totalValue, levels) {
    let level = 0;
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
    
    return level;
}

/**
 * 分析目录中的文件
 */
function findDatFiles(directory = '.') {
    const files = fs.readdirSync(directory);
    return files.filter(file => 
        file.includes('SyncContainerData_raw_') && file.endsWith('.dat')
    );
}

module.exports = {
    generateUID,
    getConfigName,
    convertDatToJson,
    buildConfigIdMapping,
    findSetLevel,
    findDatFiles
};
