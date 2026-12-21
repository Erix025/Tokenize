// 模型与外星合同。
// - MODELS：模型参数量展示、归一化计算负担与 Token 单价。
//   有效 TPS = 基础算力（N × P × E × B）÷ computeBurden；收入 = 有效 TPS × 出售比例 × tokenPrice。
// - CONTRACTS：按有效 TPS 验收的一次性合同，不依赖科技树或札记。
//   modelId 表示验收时使用的模型；达到 acceptanceTps 后触发通知并交付 deliverModelId。
//   标题与正文中文写在这里，英文在 locales/en.js 的 contracts 里按 id 对应。
export const MODELS = [
  {
    id: 'model-trial',
    name: '试运行模型',
    params: 'Trial',
    computeBurden: 1,
    tokenPrice: 1,
  },
  {
    id: 'model-0.6b',
    name: '0.6B 模型',
    params: '0.6B',
    computeBurden: 5,
    tokenPrice: 5,
  },
];

export const CONTRACTS = [
  {
    id: 'contract-trial',
    modelId: 'model-trial',
    acceptanceTps: 500,
    deliverModelId: 'model-0.6b',
    title: '试运行验收通知',
    text: '试运行验收通过。正式下发 0.6B 模型权重，请继续按 TPS 要求完成推理交付。',
  },
];
