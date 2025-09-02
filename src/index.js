/**
 * 模组分析优化器 - 主入口文件
 * 处理命令行参数和启动逻辑
 */
const ModAnalyzerOptimizer = require('./ModAnalyzerOptimizer');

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
        console.log('  node src/index.js                                    # 分析当前目录');
        console.log('  node src/index.js --threshold <数值>                 # 设置模组筛选阈值');
        console.log('  node src/index.js --min-sum <数值>                   # 设置组合筛选阈值');
        console.log('  node src/index.js --exclude <属性1,属性2,...>        # 设置排除属性');
        console.log('  node src/index.js --priority <属性1,属性2,...>       # 设置优先属性');
        console.log('  node src/index.js --types <类型1,类型2,...>          # 设置模组类型');
        console.log('  node src/index.js --qualities <品质1,品质2,...>      # 设置模组品质');
        console.log('  node src/index.js --dir <目录>                      # 分析指定目录');
        console.log('  node src/index.js --convert <dat文件>               # 转换.dat文件');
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
        console.log('  node src/index.js --types support,attack --qualities 02,03');
        console.log('  node src/index.js --types defense --qualities 01,02,03');
        console.log('  node src/index.js --types attack,support,defense --qualities 03');
        console.log('  node src/index.js --priority "智力加持,幸运专注" --types support');
        console.log('  node src/index.js --priority "特攻治疗加持,专精治疗加持" --exclude "力量加持"');
    }
}

// 如果直接运行此文件
if (require.main === module) {
    main();
}

module.exports = { main, ModAnalyzerOptimizer };
