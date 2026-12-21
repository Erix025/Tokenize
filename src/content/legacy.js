// 旧版 B 类设施合并成设施后的等级折算表：按旧设施贡献的 B 折算到新设施的等级。
export const LEGACY_FACILITY_MIGRATION = [
  { to: 'bookkeeping', from: { 'clay-token': 0.08, 'record-keeper': 0.1 } },
  { to: 'crew-management', from: { 'team-leader': 0.15, 'standard-workflow': 0.18, 'task-board': 0.1 } },
  { to: 'crew-welfare', from: { 'rest-break': 0.08, 'simple-meals': 0.12 } },
  { to: 'workshop-management', from: { copyist: 0.15, proofreader: 0.2, 'division-of-labor': 0.25 } },
  { to: 'workshop-operations', from: { 'shift-system': 0.12, 'paper-making': 0.1 } },
  { to: 'factory-management', from: { 'unified-record': 0.2, 'task-dispatch': 0.3, 'workshop-manager': 0.35 } },
  { to: 'factory-support', from: { 'basic-welfare': 0.15, 'tool-repair': 0.1 } },
];
