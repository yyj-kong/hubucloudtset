import { NextRequest } from 'next/server';

import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';

const prisma = db as any;

function normalizeDateDay(date: Date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * 批量删除中奖记录
 * POST: { ids?: string[]; date?: string } // date = YYYY-MM-DD 表示删除该日期全部
 */
export async function POST(request: NextRequest) {
    try {
        await requireAdmin(request);
        const body = await request.json();
        const ids = Array.isArray(body?.ids) ? (body.ids as string[]).filter(Boolean) : [];
        const dateStr = body?.date ? String(body.date) : '';

        const or: any[] = [];
        if (ids.length) or.push({ id: { in: ids } });
        if (dateStr) {
            const parsed = new Date(dateStr);
            if (!Number.isNaN(parsed.getTime())) {
                const start = normalizeDateDay(parsed);
                const end = new Date(start);
                end.setDate(end.getDate() + 1);
                or.push({ date: { gte: start, lt: end } });
            }
        }
        if (!or.length) return ResponseUtil.error('请提供要删除的 id 列表或有效日期', 400);

        const result = await prisma.prizeWinner.deleteMany({ where: { OR: or } });
        return ResponseUtil.success({ count: result.count }, '批量删除成功');
    } catch (error) {
        return ResponseUtil.serverError('批量删除中奖记录失败', error as Error);
    }
}
