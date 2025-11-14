import { NextRequest } from 'next/server';

import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';

const prisma = db as any;

/**
 * 批量删除奖项
 * POST: { ids?: string[]; seqs?: string[] }
 */
export async function POST(request: NextRequest) {
    try {
        await requireAdmin(request);
        const body = await request.json();
        const ids = Array.isArray(body?.ids) ? (body.ids as string[]).filter(Boolean) : [];
        const seqs = Array.isArray(body?.seqs) ? (body.seqs as string[]).filter(Boolean) : [];

        if (!ids.length && !seqs.length) {
            return ResponseUtil.error('请提供要删除的 id 列表或序号列表', 400);
        }

        const where: any = { OR: [] as any[] };
        if (ids.length) where.OR.push({ id: { in: ids } });
        if (seqs.length) where.OR.push({ seq: { in: seqs } });

        const result = await prisma.prize.deleteMany({ where });
        return ResponseUtil.success({ count: result.count }, '批量删除成功');
    } catch (error) {
        return ResponseUtil.serverError('批量删除奖项失败', error as Error);
    }
}
