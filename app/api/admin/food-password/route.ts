import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';
import { requireAdmin } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/response';

/**
 * GET /api/admin/food-password
 * 列出口令历史（管理员）
 */
export async function GET(request: NextRequest) {
    try {
        await requireAdmin(request);

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '10');
        const skip = (page - 1) * limit;

        const [list, total] = await Promise.all([
            db.foodPasswordHistory.findMany({
                orderBy: { date: 'desc' },
                skip,
                take: limit,
            }),
            db.foodPasswordHistory.count(),
        ]);

        return ResponseUtil.success({
            list,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'UNAUTHORIZED') {
                return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
            }
            if (error.message === 'FORBIDDEN') {
                return ResponseUtil.authError(ERROR_MESSAGES.ADMIN_REQUIRED, 403);
            }
        }
        return ResponseUtil.serverError(
            `获取口令历史失败: ${(error as Error)?.message || '未知错误'}`,
            error as Error
        );
    }
}

/**
 * POST /api/admin/food-password
 * 设置今日口令并记录历史（管理员）
 */
export async function POST(request: NextRequest) {
    try {
        await requireAdmin(request);

        const body = await request.json();
        const { password, description } = body as { password?: string; description?: string };

        if (!password) {
            return ResponseUtil.error('口令不能为空', 400);
        }

        // 更新 Config 当前口令
        const config = await db.config.upsert({
            where: { key: 'food_password' },
            update: { value: password, description },
            create: { key: 'food_password', value: password, description },
        });

        // 写入历史
        const history = await db.foodPasswordHistory.create({
            data: {
                date: new Date(),
                password,
                description,
            },
        });

        return ResponseUtil.success({ config, history }, '口令已更新并记录历史');
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'UNAUTHORIZED') {
                return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
            }
            if (error.message === 'FORBIDDEN') {
                return ResponseUtil.authError(ERROR_MESSAGES.ADMIN_REQUIRED, 403);
            }
        }
        return ResponseUtil.serverError(
            `设置口令失败: ${(error as Error)?.message || '未知错误'}`,
            error as Error
        );
    }
}
