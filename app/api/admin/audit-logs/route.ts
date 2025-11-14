import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil, ERROR_MESSAGES } from '@/lib/response';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
    try {
        await requireAdmin(request);

        const { searchParams } = new URL(request.url);
        const operatorId = searchParams.get('operatorId');
        const action = searchParams.get('action');
        const targetId = searchParams.get('targetId');
        const limit = searchParams.get('limit');
        const offset = searchParams.get('offset');

        const where: any = {};

        if (operatorId) {
            where.operatorId = operatorId;
        }

        if (action) {
            where.action = { contains: action };
        }

        if (targetId) {
            where.targetId = targetId;
        }

        const take = limit ? parseInt(limit, 10) : 100;
        const skip = offset ? parseInt(offset, 10) : 0;

        const [logs, total] = await Promise.all([
            db.auditLog.findMany({
                where,
                include: {
                    operator: {
                        select: {
                            id: true,
                            name: true,
                            user: true,
                            role: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
                take,
                skip,
            }),
            db.auditLog.count({ where }),
        ]);

        return ResponseUtil.success({
            logs,
            total,
            limit: take,
            offset: skip,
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
        return ResponseUtil.serverError('获取审计日志失败', error as Error);
    }
}
