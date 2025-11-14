import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';
import { requireAdmin } from '@/lib/auth';

const prisma = db as any;

/**
 * 管理员操作奖池
 * GET: 列表
 * POST: 新增 { seq, title, restaurantId? }
 * PUT: 更新 { id, seq?, title?, restaurantId? }
 * DELETE: 删除 { id }
 */
export async function GET(request: NextRequest) {
    try {
        await requireAdmin(request);
        const { searchParams } = new URL(request.url);

        const pageParam = Number.parseInt(searchParams.get('page') || '1', 10);
        const limitParam = Number.parseInt(searchParams.get('limit') || '20', 10);
        const keyword = (searchParams.get('keyword') || '').trim();

        const page = Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;
        let limit = Number.isNaN(limitParam) || limitParam < 1 ? 20 : limitParam;
        limit = Math.min(limit, 200);

        const where = keyword
            ? {
                  OR: [
                      { title: { contains: keyword, mode: 'insensitive' } },
                      { seq: { contains: keyword, mode: 'insensitive' } },
                      {
                          restaurant: {
                              is: {
                                  name: { contains: keyword, mode: 'insensitive' },
                              },
                          },
                      },
                  ],
              }
            : {};

        const [total, list] = await Promise.all([
            prisma.prize.count({ where }),
            prisma.prize.findMany({
                where,
                orderBy: [
                    { seq: 'asc' },
                    // 关联餐厅存在时按餐厅名称排序确保“餐厅按照序号排列”+名称次序
                    { restaurant: { name: 'asc' } },
                    { createdAt: 'asc' },
                ],
                include: {
                    restaurant: {
                        select: {
                            id: true,
                            name: true,
                            address: true,
                        },
                    },
                },
                skip: (page - 1) * limit,
                take: limit,
            }),
        ]);

        return ResponseUtil.success({
            list,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        });
    } catch (error) {
        return ResponseUtil.serverError('获取奖池失败', error as Error);
    }
}

export async function POST(request: NextRequest) {
    try {
        await requireAdmin(request);
        const body = await request.json();
        const { seq, title, restaurantId } = body as {
            seq?: string | number;
            title: string;
            restaurantId?: string | null;
        };
        if (!title) return ResponseUtil.error('奖项标题不能为空', 400);
        const normalizedSeq = seq === undefined ? '' : String(seq).trim();
        if (normalizedSeq) {
            const exists = await prisma.prize.findFirst({
                where: {
                    seq: { equals: normalizedSeq, mode: 'insensitive' },
                },
                select: { id: true },
            });
            if (exists) return ResponseUtil.error(`序号“${normalizedSeq}”已存在，不能重复`, 400);
        }
        const prize = await prisma.prize.create({
            data: {
                seq: normalizedSeq,
                title,
                restaurantId: restaurantId ? restaurantId : null,
            },
        });
        return ResponseUtil.success({ prize }, '创建奖项成功');
    } catch (error) {
        return ResponseUtil.serverError('创建奖项失败', error as Error);
    }
}

export async function PUT(request: NextRequest) {
    try {
        await requireAdmin(request);
        const body = await request.json();
        const { id, seq, title, restaurantId } = body as {
            id: string;
            seq?: string | number;
            title?: string;
            restaurantId?: string | null;
        };
        if (!id) return ResponseUtil.error('缺少奖项 id', 400);
        const normalizedSeq = seq === undefined ? undefined : String(seq ?? '').trim();
        if (normalizedSeq) {
            const exists = await prisma.prize.findFirst({
                where: {
                    seq: { equals: normalizedSeq, mode: 'insensitive' },
                    NOT: { id },
                },
                select: { id: true },
            });
            if (exists) return ResponseUtil.error(`序号“${normalizedSeq}”已存在，不能重复`, 400);
        }
        const prize = await prisma.prize.update({
            where: { id },
            data: {
                ...(normalizedSeq !== undefined ? { seq: normalizedSeq } : {}),
                ...(title !== undefined ? { title } : {}),
                restaurantId: restaurantId ?? null,
            },
        });
        return ResponseUtil.success({ prize }, '更新成功');
    } catch (error) {
        return ResponseUtil.serverError('更新奖项失败', error as Error);
    }
}

export async function DELETE(request: NextRequest) {
    try {
        await requireAdmin(request);
        const url = new URL(request.url);
        const id = url.searchParams.get('id');
        if (!id) return ResponseUtil.error('缺少 id', 400);
        await prisma.prize.delete({ where: { id } });
        return ResponseUtil.success(null, '删除成功');
    } catch (error) {
        return ResponseUtil.serverError('删除奖项失败', error as Error);
    }
}
