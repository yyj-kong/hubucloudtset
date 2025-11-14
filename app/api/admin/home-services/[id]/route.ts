import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { ResponseUtil } from '@/lib/response';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        await requireAdmin(request);
        const { id } = await params;

        const service = await db.homeService.findUnique({
            where: { id },
        });

        if (!service) {
            return ResponseUtil.clientError('服务不存在', 404);
        }

        return ResponseUtil.success(service);
    } catch (error: any) {
        if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
            return ResponseUtil.authError(error.message);
        }
        return ResponseUtil.serverError('获取服务失败', error);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        await requireAdmin(request);
        const { id } = await params;
        const body = await request.json();

        const { title, href, icon, description, color, enabled, isComingSoon, isExternal } = body;

        const service = await db.homeService.update({
            where: { id },
            data: {
                ...(title !== undefined && { title }),
                ...(href !== undefined && { href }),
                ...(icon !== undefined && { icon }),
                ...(description !== undefined && { description }),
                ...(color !== undefined && { color }),
                ...(enabled !== undefined && { enabled }),
                ...(isComingSoon !== undefined && { isComingSoon }),
                ...(isExternal !== undefined && { isExternal }),
            },
        });

        return ResponseUtil.success(service, '更新成功');
    } catch (error: any) {
        if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
            return ResponseUtil.authError(error.message);
        }
        return ResponseUtil.serverError('更新失败', error);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdmin(request);
        const { id } = await params;

        await db.homeService.delete({
            where: { id },
        });

        return ResponseUtil.success(null, '删除成功');
    } catch (error: any) {
        if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
            return ResponseUtil.authError(error.message);
        }
        return ResponseUtil.serverError('删除失败', error);
    }
}
