import { NextRequest } from 'next/server';
import { createId } from '@paralleldrive/cuid2';

import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';

type RawPrizeImport = {
    title?: unknown;
    seq?: unknown;
    restaurantId?: unknown;
};

export async function POST(request: NextRequest) {
    try {
        await requireAdmin(request);
        const prisma = db as any;
        const body = await request.json();
        const items: RawPrizeImport[] = Array.isArray(body?.items) ? body.items : [];

        if (!items.length) {
            return ResponseUtil.error('导入数据不能为空', 400);
        }

        const errors: string[] = [];
        const toCreate = items.reduce<
            Array<{ id: string; title: string; seq: string; restaurantId: string | null }>
        >((acc, raw, index) => {
            const title = typeof raw?.title === 'string' ? raw.title.trim() : '';
            if (!title) {
                errors.push(`第 ${index + 1} 行：缺少奖项名称`);
                return acc;
            }

            const seqValue =
                raw?.seq === undefined || raw?.seq === null ? '' : String(raw.seq).trim();

            const restaurantId =
                typeof raw?.restaurantId === 'string' && raw.restaurantId.trim()
                    ? raw.restaurantId.trim()
                    : null;

            acc.push({
                id: createId(),
                title,
                seq: seqValue,
                restaurantId,
            });
            return acc;
        }, []);

        if (!toCreate.length) {
            return ResponseUtil.error(errors.length ? errors.join('\n') : '没有可导入的数据', 400);
        }

        await prisma.$transaction(toCreate.map((item) => prisma.prize.create({ data: item })));

        return ResponseUtil.success(
            {
                count: toCreate.length,
                errors,
            },
            '批量导入奖项完成'
        );
    } catch (error) {
        return ResponseUtil.serverError('批量导入奖项失败', error as Error);
    }
}
