import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import sharp from 'sharp';

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function printHelp() {
    console.log(`
Usage: node scripts/convert-to-webp.mjs [directory] [--quality=85] [--lossless] [--overwrite]

Args:
  directory    根目录（默认 public/banner）

Options:
  --quality    WebP 质量，0-100，默认 85（越大越清晰，体积越大）
  --lossless   无损模式（开启后会忽略质量参数）
  --overwrite  覆盖已存在的 .webp 文件（默认不覆盖）

Examples:
  node scripts/convert-to-webp.mjs
  node scripts/convert-to-webp.mjs public/images --quality=80
  node scripts/convert-to-webp.mjs public/banner --lossless
`);
}

function parseArgs(argv) {
    const args = { dir: 'public/banner', quality: 85, lossless: false, overwrite: false };
    for (const a of argv.slice(2)) {
        if (a === '-h' || a === '--help') return { ...args, help: true };
        if (a.startsWith('--quality=')) {
            const q = Number(a.split('=')[1]);
            if (!Number.isNaN(q) && q >= 0 && q <= 100) args.quality = q;
            continue;
        }
        if (a === '--lossless') {
            args.lossless = true;
            continue;
        }
        if (a === '--overwrite') {
            args.overwrite = true;
            continue;
        }
        // treat as directory if not option
        if (!a.startsWith('--')) args.dir = a;
    }
    return args;
}

function isImage(file) {
    const ext = path.extname(file).toLowerCase();
    return ['.png', '.jpg', '.jpeg'].includes(ext);
}

async function* walk(dir) {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            yield* walk(fullPath);
        } else {
            yield fullPath;
        }
    }
}

async function convertFile(src, { quality, lossless, overwrite }) {
    const parsed = path.parse(src);
    const out = path.join(parsed.dir, parsed.name + '.webp');
    if (!overwrite && fs.existsSync(out)) {
        console.log(`↷ 跳过（已存在）: ${path.relative(process.cwd(), out)}`);
        return { skipped: true };
    }
    const start = Date.now();
    try {
        const pipeline = sharp(src);
        if (lossless) {
            await pipeline.webp({ lossless: true }).toFile(out);
        } else {
            await pipeline.webp({ quality }).toFile(out);
        }
        const ms = Date.now() - start;
        console.log(
            `✓ 转换成功: ${path.relative(process.cwd(), src)} -> ${path.relative(process.cwd(), out)} (${ms}ms)`
        );
        return { ok: true };
    } catch (e) {
        console.error(`✗ 转换失败: ${src}`, e?.message || e);
        return { ok: false };
    }
}

async function main() {
    const args = parseArgs(process.argv);
    if (args.help) return printHelp();

    const root = path.isAbsolute(args.dir) ? args.dir : path.join(process.cwd(), args.dir);
    if (!fs.existsSync(root)) {
        console.error(`目录不存在: ${root}`);
        process.exit(1);
    }

    let total = 0,
        converted = 0,
        skipped = 0,
        failed = 0;
    for await (const file of walk(root)) {
        if (!isImage(file)) continue;
        total++;
        const res = await convertFile(file, args);
        if (res?.ok) converted++;
        else if (res?.skipped) skipped++;
        else failed++;
    }
    console.log(`\n完成：扫描 ${total} 个文件；成功 ${converted}；跳过 ${skipped}；失败 ${failed}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
