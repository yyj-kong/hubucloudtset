import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { ResponseUtil } from '@/lib/response';

export async function GET(request: NextRequest) {
    try {
        await requireAdmin(request);

        const services = await db.homeService.findMany({
            orderBy: { order: 'asc' },
        });

        return ResponseUtil.success(services);
    } catch (error: any) {
        if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
            return ResponseUtil.authError(error.message);
        }
        return ResponseUtil.serverError('获取首页服务失败', error);
    }
}

export async function POST(request: NextRequest) {
    try {
        await requireAdmin(request);
        const body = await request.json();

        const { title, href, icon, description, color, enabled, isComingSoon, isExternal } = body;

        if (!title || !href || !icon) {
            return ResponseUtil.clientError('标题、链接和图标不能为空');
        }

        // 获取当前最大 order
        const maxOrderService = await db.homeService.findFirst({
            orderBy: { order: 'desc' },
            select: { order: true },
        });
        const nextOrder = (maxOrderService?.order ?? -1) + 1;

        const service = await db.homeService.create({
            data: {
                title,
                href,
                icon,
                description: description || '',
                color: color || 'bg-default-50 hover:bg-default-100 text-default-600',
                order: nextOrder,
                enabled: enabled !== undefined ? enabled : true,
                isComingSoon: isComingSoon || false,
                isExternal: isExternal || false,
            },
        });

        return ResponseUtil.success(service, '创建成功');
    } catch (error: any) {
        if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
            return ResponseUtil.authError(error.message);
        }
        return ResponseUtil.serverError('创建失败', error);
    }
}

// 批量更新排序
export async function PATCH(request: NextRequest) {
    try {
        await requireAdmin(request);
        const body = await request.json();
        const { services } = body;

        if (!Array.isArray(services)) {
            return ResponseUtil.clientError('services 必须是数组');
        }

        // 批量更新 order
        await Promise.all(
            services.map((item: { id: string; order: number }) =>
                db.homeService.update({
                    where: { id: item.id },
                    data: { order: item.order },
                })
            )
        );

        return ResponseUtil.success(null, '排序更新成功');
    } catch (error: any) {
        if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
            return ResponseUtil.authError(error.message);
        }
        return ResponseUtil.serverError('更新排序失败', error);
    }
}
