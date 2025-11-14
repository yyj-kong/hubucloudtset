import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';

// 返回口令公开阶段：none | first | second | full
function getPasswordStage(): 'none' | 'first' | 'second' | 'full' {
    // 固定使用中国标准时间 (UTC+8) 进行判断，避免服务器所在时区差异
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
    const cn = new Date(utcMs + 8 * 60 * 60 * 1000);
    const h = cn.getHours();

    // 06:00 - 11:59 公布前半部分
    if (h >= 6 && h < 12) return 'first';

    // 12:00 - 21:59 公布后半部分
    if (h >= 12 && h < 22) return 'second';

    // 22:00 - 23:59 公布全部
    if (h >= 22) return 'full';

    return 'none';
}

function mask(len: number): string {
    return '•'.repeat(len);
}

const prisma = db as any;

/**
 * GET /api/food-password
 * 获取美食口令（公开接口）
 * 仅在每天 21:50-24:00 期间返回口令
 */
export async function GET(_request: NextRequest) {
    try {
        const stage = getPasswordStage();
        const passwordKey = 'food_password';

        // 查询美食口令配置（即使未到开放时间也查询，方便返回描述）
        const config = await prisma.config.findUnique({
            where: { key: passwordKey },
        });

        // 中奖名单要求“无论何时都开放，并在次日 22:00 前仍显示前一天晚间录入的名单”
        // 约定：按北京时间将“日界”定义为每日 22:00；22:00 前展示前一自然日的名单，22:00 及之后展示当日名单。
        // 示例：11 月 12 日 23:00 录入的 11 月 12 日名单会持续显示到 11 月 13 日 21:59。
        const now = new Date();
        const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
        const cnNow = new Date(utcMs + 8 * 60 * 60 * 1000);
        const winnersDate =
            cnNow.getHours() < 22
                ? new Date(Date.UTC(cnNow.getFullYear(), cnNow.getMonth(), cnNow.getDate() - 1))
                : new Date(Date.UTC(cnNow.getFullYear(), cnNow.getMonth(), cnNow.getDate()));
        const winnersStart = new Date(winnersDate); // UTC 00:00 of label day
        const winnersEnd = new Date(winnersStart);
        winnersEnd.setUTCDate(winnersEnd.getUTCDate() + 1);

        const winners = await prisma.prizeWinner.findMany({
            where: { date: { gte: winnersStart, lt: winnersEnd } },
            // 最新的在最前：记录时间降序，其次按奖项序号
            orderBy: [{ createdAt: 'desc' }, { prizeSeq: 'asc' }],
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

        // 密码展示逻辑保持原规则（06:00 起部分公开，22:00 全部），但始终返回当前有效的中奖名单。
        if (stage === 'none') {
            return ResponseUtil.success({
                available: false,
                password: null,
                message: '口令每日 06:00 起部分公开，22:00 全部公开（以北京时间为准）',
                description: config?.description,
                winners,
                winnersDate: winnersStart.toISOString().slice(0, 10),
            });
        }

        if (!config || !config.value) {
            return ResponseUtil.success({
                available: true,
                password: null,
                message: '今日口令尚未设置',
                description: config?.description,
                winners,
                winnersDate: winnersStart.toISOString().slice(0, 10),
            });
        }

        const full = config.value;
        const mid = Math.ceil(full.length / 2);
        let displayed = full;
        let message = '今日美食口令（全部公开）';

        if (stage === 'first') {
            displayed = full.slice(0, mid) + mask(full.length - mid);
            message = '今日美食口令（部分公开：前半部分）';
        } else if (stage === 'second') {
            displayed = mask(mid) + full.slice(mid);
            message = '今日美食口令（部分公开：后半部分）';
        }

        return ResponseUtil.success({
            available: true,
            password: displayed,
            message,
            description: config.description,
            winners,
            winnersDate: winnersStart.toISOString().slice(0, 10),
        });
    } catch (error) {
        return ResponseUtil.serverError('获取美食口令失败', error as Error);
    }
}
