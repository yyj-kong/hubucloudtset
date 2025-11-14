import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil, ERROR_MESSAGES } from '@/lib/response';
import { requireAdmin } from '@/lib/auth';
import { createAuditLog, AuditAction } from '@/lib/audit';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAdmin(request);
        const { id } = await params;
        const body = await request.json();

        const existingUser = await db.user.findUnique({
            where: { id },
        });

        if (!existingUser) {
            return ResponseUtil.error('用户不存在', 404);
        }

        const { role } = body;

        if (!role || !['USER', 'HELPER', 'ADMIN'].includes(role)) {
            return ResponseUtil.error('无效的角色', 400);
        }

        // 防止修改自己的角色
        if (id === user.userId) {
            return ResponseUtil.error('不能修改自己的角色', 400);
        }

        const updatedUser = await db.user.update({
            where: { id },
            data: { role },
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
        await createAuditLog({
            action: AuditAction.USER_UPDATE_ROLE,
            operatorId: user.userId,
            targetId: id,
            targetName: updatedUser.name,
            details: `将角色从 ${existingUser.role} 修改为 ${role}`,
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
        return ResponseUtil.serverError('更新用户角色失败', error as Error);
    }
}
