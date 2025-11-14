import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil, ERROR_MESSAGES } from '@/lib/response';
import { requireHelper } from '@/lib/auth';
import { createAuditLog, AuditAction } from '@/lib/audit';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireHelper(request);
        const { id } = await params;
        const body = await request.json();

        const existingUser = await db.user.findUnique({
            where: { id },
        });

        if (!existingUser) {
            return ResponseUtil.error('用户不存在', 404);
        }

        const updateData: any = {};

        if (body.isBlackCard !== undefined) {
            updateData.isBlackCard = body.isBlackCard;

            // 如果设置为黑卡用户，记录激活时间
            if (body.isBlackCard && !existingUser.isBlackCard) {
                updateData.blackCardActivatedAt = new Date();
            }

            // 如果取消黑卡，清除激活时间
            if (!body.isBlackCard && existingUser.isBlackCard) {
                updateData.blackCardActivatedAt = null;
            }
        }

        const updatedUser = await db.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                user: true,
                name: true,
                avatar: true,
                phone: true,
                studentId: true,
                major: true,
                grade: true,
                role: true,
                isBlackCard: true,
                blackCardExpireAt: true,
                blackCardActivatedAt: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        // 记录审计日志
        const details = updateData.isBlackCard ? '设置为黑卡用户' : '取消黑卡用户';

        await createAuditLog({
            action: AuditAction.USER_UPDATE_BLACK_CARD,
            operatorId: user.userId,
            targetId: id,
            targetName: updatedUser.name,
            details,
        });

        return ResponseUtil.success({ user: updatedUser });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'UNAUTHORIZED') {
                return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
            }
            if (error.message === 'FORBIDDEN') {
                return ResponseUtil.authError(ERROR_MESSAGES.ADMIN_REQUIRED, 403);
            }
        }
        return ResponseUtil.serverError('更新黑卡状态失败', error as Error);
    }
}
