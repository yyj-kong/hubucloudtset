import { NextRequest } from 'next/server';

import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';

type RawWinnerImport = {
    name?: unknown;
    prizeSeq?: unknown;
    date?: unknown;
};

// 解析 YYYY-MM-DD 为 UTC 00:00，默认使用“北京时间”的当日
function parseDateOnlyToUTC(input?: string): Date {
    if (input && input.trim()) {
        const trimmed = input.trim();
        const m = trimmed.match(/^([0-9]{4})[/-]([0-9]{1,2})[/-]([0-9]{1,2})$/);
        if (m) {
            const y = Number(m[1]);
            const mo = Number(m[2]) - 1;
            const d = Number(m[3]);
            return new Date(Date.UTC(y, mo, d));
        }
    }
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
    const cn = new Date(utcMs + 8 * 60 * 60 * 1000);
    return new Date(Date.UTC(cn.getFullYear(), cn.getMonth(), cn.getDate()));
}

export async function POST(request: NextRequest) {
    try {
        await requireAdmin(request);
        const prisma = db as any;
        const body = await request.json();
        const items: RawWinnerImport[] = Array.isArray(body?.items) ? body.items : [];

        if (!items.length) {
            return ResponseUtil.error('导入数据不能为空', 400);
        }

        const errors: string[] = [];
        const toCreate = items.reduce<
            Array<{
                name: string;
                prizeSeq: string;
                date: Date;
            }>
        >((acc, raw, index) => {
            const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
            if (!name) {
                errors.push(`第 ${index + 1} 行：缺少中奖者姓名`);
                return acc;
            }

            const prizeSeq = typeof raw?.prizeSeq === 'string' ? raw.prizeSeq.trim() : '';
            if (!prizeSeq) {
                errors.push(`第 ${index + 1} 行：缺少关联奖项序号`);
                return acc;
            }

            const dateValue = typeof raw?.date === 'string' ? raw.date : undefined;
            const date = parseDateOnlyToUTC(dateValue);

            acc.push({
                name,
                prizeSeq,
                date,
            });
            return acc;
        }, []);

        if (!toCreate.length) {
            return ResponseUtil.error(errors.length ? errors.join('\n') : '没有可导入的数据', 400);
        }

        const relatedPrizes = (await prisma.prize.findMany({
            select: { id: true, seq: true },
        })) as Array<{ id: string; seq: string | null }>;
        const prizeMap = new Map<string, string>(
            relatedPrizes
                .map((prize: { id: string; seq: string | null }) => ({
                    id: prize.id,
                    key: (prize.seq ?? '').trim().toLowerCase(),
                }))
                .filter((item): item is { id: string; key: string } => Boolean(item.key))
                .map((item) => [item.key, item.id] as const)
        );

        const unmatchedSeq = new Set<string>();
        toCreate.forEach((item) => {
            const key = item.prizeSeq.trim().toLowerCase();
            if (!prizeMap.has(key)) {
                unmatchedSeq.add(item.prizeSeq);
            }
        });
        unmatchedSeq.forEach((seq) => {
            errors.push(`序号 ${seq} 未匹配到奖项，将按原序号保存`);
        });

        await prisma.$transaction(
            toCreate.map((item) =>
                prisma.prizeWinner.create({
                    data: {
                        name: item.name,
                        prizeSeq: item.prizeSeq,
                        prizeId: prizeMap.get(item.prizeSeq.trim().toLowerCase()) ?? null,
                        date: item.date,
                    },
                })
            )
        );

        return ResponseUtil.success(
            {
                count: toCreate.length,
                errors,
            },
            '批量导入中奖者完成'
        );
    } catch (error) {
        return ResponseUtil.serverError('批量导入中奖者失败', error as Error);
    }
}
