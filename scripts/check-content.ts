import { validateContent } from '../src/lib/validate';

const result = validateContent();

for (const warning of result.warnings) console.warn(`警告：${warning}`);
for (const error of result.errors) console.error(`错误：${error}`);

if (result.errors.length > 0) {
  console.error(`\n内容检查未通过：${result.errors.length} 个错误。`);
  process.exit(1);
}

console.log(
  `内容检查通过：预算、日期、来源引用和清单都没有问题。${result.warnings.length ? `另有 ${result.warnings.length} 条提醒。` : ''}`
);
