import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil } from '@/lib/response';

export async function GET(_request: NextRequest) {
    try {
        const services = await db.homeService.findMany({
            where: { enabled: true },
            orderBy: { order: 'asc' },
            select: {
                id: true,
                title: true,
                href: true,
                icon: true,
                description: true,
                color: true,
                order: true,
                isComingSoon: true,
                isExternal: true,
            },
        });

        return ResponseUtil.success(services);
    } catch (error) {
        return ResponseUtil.serverError('获取首页服务失败', error as Error);
    }
}
