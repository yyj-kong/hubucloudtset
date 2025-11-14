import { NextRequest } from 'next/server';

import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';

// 解析 YYYY-MM-DD 为 UTC 00:00 的 Date，避免服务器时区导致的偏移
function parseDateOnlyToUTC(dateStr: string): Date | null {
    const m = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    if (Number.isNaN(y) || Number.isNaN(mo) || Number.isNaN(d)) return null;
    return new Date(Date.UTC(y, mo, d));
}

// 获取“北京时间”下的当日（或给定时间）年月日
function getCnDateParts(base: Date = new Date()): { y: number; m: number; d: number } {
    const utcMs = base.getTime() + base.getTimezoneOffset() * 60_000;
    const cn = new Date(utcMs + 8 * 60 * 60 * 1000);
    return { y: cn.getFullYear(), m: cn.getMonth(), d: cn.getDate() };
}

function rangeUTCFromYMD(y: number, m: number, d: number): { gte: Date; lt: Date } {
    const start = new Date(Date.UTC(y, m, d));
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    return { gte: start, lt: end };
}

const prisma = db as any;

export async function GET(request: NextRequest) {
    try {
        await requireAdmin(request);
        const { searchParams } = new URL(request.url);
        const dateStr = searchParams.get('date');
        const pageParam = Number.parseInt(searchParams.get('page') || '1', 10);
        const limitParam = Number.parseInt(searchParams.get('limit') || '20', 10);
        const keyword = (searchParams.get('keyword') || '').trim();
        const prizeSeqFilter = (searchParams.get('prizeSeq') || '').trim();

        const page = Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;
        let limit = Number.isNaN(limitParam) || limitParam < 1 ? 20 : limitParam;
        limit = Math.min(limit, 200);

        let keywordDateRange: { gte: Date; lt: Date } | null = null;
        if (keyword) {
            const normalizedKeyword = keyword.replace(/\s+/g, '');
            const datePattern = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/;
            const dateMatch = normalizedKeyword.match(datePattern);
            if (dateMatch) {
                const [, y, m, d] = dateMatch;
                const year = Number.parseInt(y, 10);
                const month = Number.parseInt(m, 10) - 1;
                const day = Number.parseInt(d, 10);
                const { gte, lt } = rangeUTCFromYMD(year, month, day);
                keywordDateRange = { gte, lt };
            }
        }

        const orConditions = keyword
            ? [
                  { name: { contains: keyword, mode: 'insensitive' } },
                  { prizeSeq: { contains: keyword, mode: 'insensitive' } },
                  {
                      prize: {
                          is: {
                              title: { contains: keyword, mode: 'insensitive' },
                          },
                      },
                  },
              ]
            : [];

        if (keywordDateRange) {
            orConditions.push({ date: keywordDateRange } as any);
        }

        const where = {
            ...(dateStr
                ? (() => {
                      const target = parseDateOnlyToUTC(dateStr);
                      if (!target) return {};
                      const start = target;
                      const end = new Date(start);
                      end.setUTCDate(end.getUTCDate() + 1);
                      return { date: { gte: start, lt: end } };
                  })()
                : {}),
            ...(prizeSeqFilter
                ? {
                      prizeSeq: {
                          equals: prizeSeqFilter,
                          mode: 'insensitive',
                      },
                  }
                : {}),
            ...(orConditions.length ? { OR: orConditions } : {}),
        };

        const [total, list] = await Promise.all([
            prisma.prizeWinner.count({ where }),
            prisma.prizeWinner.findMany({
                where,
                // 最新的在最前：日期降序，其次记录时间降序，再按奖项序号
                orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { prizeSeq: 'asc' }],
                include: {
                    prize: {
                        select: {
                            id: true,
                            title: true,
                            seq: true,
                            restaurant: {
                                select: {
                                    id: true,
                                    name: true,
                                    address: true,
                                },
                            },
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
        return ResponseUtil.serverError('获取中奖记录失败', error as Error);
    }
}

export async function POST(request: NextRequest) {
    try {
        await requireAdmin(request);
        const body = await request.json();
        const { name, prizeSeq, date, prizeId } = body as {
            name: string;
            prizeSeq: string;
            date?: string; // YYYY-MM-DD
            prizeId?: string;
        };

        if (!name || !prizeSeq) {
            return ResponseUtil.error('缺少必要字段', 400);
        }

        // 使用 UTC 00:00 存入“逻辑日期”，避免跨时区偏移
        let normalizedDate: Date;
        if (date) {
            const parsed = parseDateOnlyToUTC(date);
            if (!parsed) return ResponseUtil.error('日期格式错误，应为 YYYY-MM-DD', 400);
            normalizedDate = parsed;
        } else {
            const { y, m, d } = getCnDateParts(new Date());
            normalizedDate = new Date(Date.UTC(y, m, d));
        }
        const normalizedSeq = prizeSeq.trim();

        let prize = null;
        if (prizeId) {
            prize = await prisma.prize.findUnique({ where: { id: prizeId } });
        }

        if (!prize) {
            prize = await prisma.prize.findFirst({
                where: {
                    seq: {
                        equals: normalizedSeq,
                        mode: 'insensitive',
                    },
                },
            });
        }

        const winner = await prisma.prizeWinner.create({
            data: {
                name,
                prizeSeq: normalizedSeq,
                prizeId: prize?.id || null,
                date: normalizedDate,
            },
            include: {
                prize: {
                    select: {
                        id: true,
                        title: true,
                        seq: true,
                        restaurant: {
                            select: {
                                id: true,
                                name: true,
                                address: true,
                            },
                        },
                    },
                },
            },
        });

        return ResponseUtil.success({ winner }, '添加中奖者成功');
    } catch (error) {
        return ResponseUtil.serverError('添加中奖者失败', error as Error);
    }
}

export async function DELETE(request: NextRequest) {
    try {
        await requireAdmin(request);
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return ResponseUtil.error('缺少必要字段', 400);
        }

        await prisma.prizeWinner.delete({ where: { id } });

        return ResponseUtil.success(null, '删除中奖记录成功');
    } catch (error) {
        return ResponseUtil.serverError('删除中奖记录失败', error as Error);
    }
}
