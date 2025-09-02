/**
 * 模组分析优化器 - 常量配置
 */

// 属性名称映射
const PART_ID_NAMES = {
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
const SET_LEVELS = [1, 4, 8, 12, 16, 20];

// 模组类型映射
const MOD_TYPE_MAP = {
    1: 'attack',
    2: 'support', 
    3: 'defense'
};

// 模组品质映射
const MOD_QUALITY_MAP = {
    1: '01',
    2: '02',
    3: '03'
};

// 模组类型名称
const MOD_TYPE_NAMES = {
    'attack': '攻击模组',
    'support': '辅助模组', 
    'defense': '守护模组'
};

// 模组品质名称
const MOD_QUALITY_NAMES = {
    '01': '普通',
    '02': '高性能',
    '03': '卓越'
};

// 配置ID名称映射
const CONFIG_ID_NAMES = {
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

// 默认配置
const DEFAULT_CONFIG = {
    MIN_TOTAL_BONUS: 8,
    MIN_ATTRIBUTE_SUM: 50,
    REQUIRED_ATTRIBUTES: ["智力加持", "特攻治疗加持"],
    PRIORITY_ATTRIBUTES: ["智力加持", "幸运专注", "特攻治疗加持", "专精治疗加持", "攻速专注"],
    MOD_TYPES: ['support'],
    MOD_QUALITIES: ['02', '03']
};

module.exports = {
    PART_ID_NAMES,
    SET_LEVELS,
    MOD_TYPE_MAP,
    MOD_QUALITY_MAP,
    MOD_TYPE_NAMES,
    MOD_QUALITY_NAMES,
    CONFIG_ID_NAMES,
    DEFAULT_CONFIG
};
