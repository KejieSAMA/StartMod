# 模组分析优化器 - 模块化架构

## 📁 项目结构

```
src/
├── config/                 # 配置文件
│   └── constants.js       # 常量配置（属性映射、套装等级等）
├── utils/                  # 工具函数
│   └── helpers.js         # 辅助函数（UID生成、文件转换等）
├── models/                 # 数据模型
│   └── Module.js          # 模组数据模型类
├── services/               # 核心服务
│   ├── CalculationService.js           # 计算服务（属性计算、得分计算）
│   ├── ModuleFilterService.js          # 模组筛选服务
│   └── CombinationOptimizerService.js  # 组合优化服务
├── ModAnalyzerOptimizer.js # 主类（整合所有服务）
└── index.js               # 主入口文件（命令行接口）
```

## 🏗️ 架构设计

### 1. 配置层 (Config)
- **`constants.js`**: 集中管理所有常量配置
  - 属性名称映射
  - 套装等级阈值
  - 模组类型和品质映射
  - 默认配置参数

### 2. 工具层 (Utils)
- **`helpers.js`**: 提供通用工具函数
  - UID生成
  - 文件转换
  - 数据映射构建
  - 套装等级查找

### 3. 模型层 (Models)
- **`Module.js`**: 模组数据模型
  - 封装模组属性和方法
  - 提供数据转换接口
  - 支持静态工厂方法

### 4. 服务层 (Services)
- **`CalculationService.js`**: 核心计算逻辑
  - 属性总和计算
  - 套装等级计算
  - 组合得分计算
  - 优先属性奖励计算

- **`ModuleFilterService.js`**: 模组筛选逻辑
  - 类型和品质筛选
  - 属性排除筛选
  - 递归数据搜索
  - 筛选条件显示

- **`CombinationOptimizerService.js`**: 组合优化逻辑
  - 组合生成算法
  - 最优组合搜索
  - 前N组合获取
  - 性能优化策略

### 5. 主类层 (Main Class)
- **`ModAnalyzerOptimizer.js`**: 统一接口类
  - 整合所有服务
  - 提供向后兼容接口
  - 管理整体流程
  - 结果输出格式化

### 6. 入口层 (Entry Point)
- **`index.js`**: 命令行接口
  - 参数解析
  - 配置验证
  - 主函数逻辑
  - 使用说明

## 🔧 使用方法

### 命令行使用
```bash
# 分析当前目录
npm run analyze

# 或直接使用
node src/index.js

# 设置筛选条件
node src/index.js --types support,attack --qualities 02,03

# 转换.dat文件
node src/index.js --convert filename.dat
```

### 编程接口使用
```javascript
const ModAnalyzerOptimizer = require('./src/ModAnalyzerOptimizer');

const analyzer = new ModAnalyzerOptimizer(12, 55);
analyzer.modTypes = ['support'];
analyzer.modQualities = ['02', '03'];
analyzer.priorityAttributes = ['智力加持', '幸运专注'];

// 分析数据
analyzer.analyzeModInfos(vData);

// 寻找最优组合
const bestCombination = analyzer.findOptimalCombination();

// 获取前10组合
const topCombinations = analyzer.getTopCombinations(10);
```

## 🚀 优势特性

### 1. 模块化设计
- **单一职责**: 每个模块只负责特定功能
- **松耦合**: 模块间通过接口通信，降低依赖
- **高内聚**: 相关功能集中在同一模块内

### 2. 可维护性
- **清晰结构**: 代码组织逻辑清晰，易于理解
- **易于扩展**: 新功能可以独立添加，不影响现有代码
- **便于测试**: 每个模块可以独立测试

### 3. 可重用性
- **服务复用**: 计算服务、筛选服务等可以在不同场景下复用
- **配置共享**: 常量配置统一管理，避免重复定义
- **工具函数**: 通用工具函数可以在多个模块中使用

### 4. 性能优化
- **算法优化**: 组合生成使用预分配数组，提升性能
- **缓存机制**: 常用计算结果缓存，避免重复计算
- **快速筛选**: 多层筛选策略，减少无效计算

## 🔄 迁移指南

### 从旧版本迁移
1. **导入路径更新**: 从 `./main.js` 改为 `./src/ModAnalyzerOptimizer`
2. **API兼容**: 主要API保持不变，向后兼容
3. **新增功能**: 可以使用新的模块化接口

### 扩展开发
1. **添加新服务**: 在 `services/` 目录下创建新服务类
2. **扩展配置**: 在 `config/constants.js` 中添加新配置项
3. **新增工具**: 在 `utils/helpers.js` 中添加新工具函数

## 📝 开发规范

### 1. 命名规范
- **文件名**: 使用PascalCase（类文件）或camelCase（工具文件）
- **类名**: 使用PascalCase，描述性强
- **方法名**: 使用camelCase，动词开头
- **常量**: 使用UPPER_SNAKE_CASE

### 2. 代码结构
- **导入顺序**: 第三方库 → 内部模块 → 相对路径
- **方法顺序**: 构造函数 → 公共方法 → 私有方法 → 静态方法
- **注释规范**: 使用JSDoc格式，描述功能、参数和返回值

### 3. 错误处理
- **统一错误**: 使用标准的Error对象
- **错误信息**: 提供清晰的中文错误描述
- **异常捕获**: 在关键位置添加try-catch块

## 🎯 未来规划

### 1. 功能扩展
- **插件系统**: 支持自定义计算算法和筛选规则
- **数据源扩展**: 支持更多游戏数据格式
- **结果导出**: 支持多种格式的结果导出

### 2. 性能优化
- **并行计算**: 利用多核CPU进行并行组合计算
- **内存优化**: 优化大数据集的内存使用
- **缓存策略**: 实现智能缓存机制

### 3. 用户体验
- **Web界面**: 提供更友好的Web操作界面
- **实时分析**: 支持实时数据分析和结果更新
- **可视化**: 添加图表和统计信息展示
